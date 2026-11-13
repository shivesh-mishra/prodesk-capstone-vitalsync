import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
process.env.JWT_SECRET = "test_secret";
process.env.CLIENT_URL = "http://localhost:5173,https://vitalsync.vercel.app";
const { default: app } = await import("./src/app.js");
const { default: User } = await import("./src/models/User.js");

const server = app.listen(0);
const base = `http://localhost:${server.address().port}`;
const get = (p, h = {}) => fetch(base + p, { headers: h }).then(async r => [r.status, await r.json().catch(() => ({}))]);
const tok = (payload, opts) => jwt.sign(payload, "test_secret", opts);
const results = [];
const check = (name, ok) => { results.push(ok); console.log(ok ? "PASS" : "FAIL", name); };

check("health 200", (await get("/api/health"))[0] === 200);
let [s, b] = await get("/api/dashboard/summary");
check("no token -> 401 NO_TOKEN", s === 401 && b.code === "NO_TOKEN");
[s, b] = await get("/api/dashboard/summary", { Authorization: "Bearer garbage" });
check("garbage token -> 401 INVALID_TOKEN", s === 401 && b.code === "INVALID_TOKEN");
[s, b] = await get("/api/dashboard/summary", { Authorization: "Bearer " + tok({ id: "1", role: "patient" }, { expiresIn: -10 }) });
check("expired token -> 401 TOKEN_EXPIRED", s === 401 && b.code === "TOKEN_EXPIRED");
const forged = jwt.sign({ id: "1", role: "doctor" }, "wrong_secret");
[s] = await get("/api/dashboard/summary", { Authorization: "Bearer " + forged });
check("token signed with wrong secret -> 401", s === 401);
[s, b] = await get("/api/dashboard/summary", { Authorization: "Bearer " + tok({ id: "1", role: "patient" }, { expiresIn: "1h" }) });
check("valid patient token -> 200", s === 200 && b.role === "patient");
[s, b] = await get("/api/dashboard/doctor-only", { Authorization: "Bearer " + tok({ id: "1", role: "patient" }) });
check("patient on doctor-only -> 403", s === 403);
[s] = await get("/api/dashboard/doctor-only", { Authorization: "Bearer " + tok({ id: "2", role: "doctor" }) });
check("doctor on doctor-only -> 200", s === 200);
let r = await fetch(base + "/api/health", { headers: { Origin: "https://vitalsync.vercel.app" } });
check("CORS allows whitelisted origin", r.headers.get("access-control-allow-origin") === "https://vitalsync.vercel.app");
r = await fetch(base + "/api/health", { headers: { Origin: "https://evil.example" } });
check("CORS blocks unknown origin", r.status === 403);
[s] = await get("/api/nope");
check("unknown api route -> 404", s === 404);

// password hashing hook (runs the real pre-save hook without a DB connection)
const u = new User({ name: "T", email: "T@Example.com", password: "SuperSecret123" });
await new Promise((res, rej) => User.schema.s.hooks.execPre("save", u, [], e => e ? rej(e) : res()));
check("password is hashed (not plaintext)", u.password !== "SuperSecret123" && u.password.startsWith("$2"));
check("bcrypt verifies original password", await bcrypt.compare("SuperSecret123", u.password));
check("email lowercased", u.email === "t@example.com");
check("password has select:false", User.schema.path("password").options.select === false);
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
server.close(); process.exit(results.every(Boolean) ? 0 : 1);
