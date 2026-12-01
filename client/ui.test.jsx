import { render, screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "./src/auth/AuthContext.jsx";
import Appointments from "./src/pages/Appointments.jsx";
import ProtectedRoute from "./src/auth/ProtectedRoute.jsx";

const b64 = (o) => btoa(JSON.stringify(o)).replace(/=/g, "");
const token = `${b64({ alg: "HS256" })}.${b64({ id: "p1", role: "patient", exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const appt = (id, name) => ({
  _id: id, status: "pending", paymentStatus: "unpaid", reason: "r-" + id,
  doctorId: { _id: "d1", name, specialization: "Cardio", consultationFee: 600 },
  patientId: { _id: "p1", name: "Alice" }, slotId: { _id: "s" + id, date: "2030-01-15", startTime: "09:00", endTime: "09:30" },
});

let deleteImpl;
beforeEach(() => {
  localStorage.setItem("vitalsync_token", token);
  global.fetch = vi.fn(async (url, opts = {}) => {
    const method = opts.method || "GET";
    const json = (status, body) => ({ status, ok: status < 400, json: async () => body });
    if (url.endsWith("/api/auth/me")) return json(200, { user: { id: "p1", name: "Alice", email: "a@t.com", role: "patient" } });
    if (url.endsWith("/api/appointments") && method === "GET") return json(200, { appointments: [appt("a1", "Alpha"), appt("a2", "Beta")] });
    if (method === "DELETE") return deleteImpl(url);
    return json(404, {});
  });
});
afterEach(cleanup);

const setup = async () => {
  render(<MemoryRouter><AuthProvider><ProtectedRoute><Appointments /></ProtectedRoute></AuthProvider></MemoryRouter>);
  await screen.findByText(/Dr. Alpha/);
};

test("delete removes the row INSTANTLY, before the API responds", async () => {
  let resolveDelete;
  deleteImpl = () => new Promise((res) => { resolveDelete = () => res({ status: 200, ok: true, json: async () => ({ id: "a1" }) }); });
  await setup();
  await userEvent.click(screen.getAllByText("Delete")[0]);
  expect(screen.queryByText(/Dr. Alpha/)).toBeNull();       // gone immediately
  expect(screen.getByText(/Dr. Beta/)).toBeTruthy();         // others untouched
  expect(global.fetch.mock.calls.some(([u, o]) => o?.method === "DELETE" && u.endsWith("/api/appointments/a1"))).toBe(true);
  resolveDelete();                                           // API finally answers
  await waitFor(() => expect(screen.queryByText(/Dr. Alpha/)).toBeNull());
});

test("failed delete is rolled back and shows an error", async () => {
  deleteImpl = async () => ({ status: 403, ok: false, json: async () => ({ message: "You do not own this appointment" }) });
  await setup();
  await userEvent.click(screen.getAllByText("Delete")[0]);
  await screen.findByText(/item restored: You do not own this appointment/);
  expect(screen.getByText(/Dr. Alpha/)).toBeTruthy();        // restored
});
