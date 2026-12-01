import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import Layout from "../components/Layout.jsx";

export default function PaymentSuccess() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId) return setError("Missing payment session");
  
    api(`/api/payments/verify?session_id=${encodeURIComponent(sessionId)}`)
      .then(setResult)
      .catch((e) => setError(e.message));
  }, [sessionId]);

  return (
    <Layout title="Payment">
      {error && <p role="alert">{error}</p>}
      {!result && !error && <p>Verifying payment with Stripe...</p>}
      {result?.paid && (
               <p>Payment verified. Paid {(result.amount / 100).toFixed(2)} {result.currency?.toUpperCase()}. Your appointment is marked as paid.</p>
    )}
      
      {result && !result.paid && <p>Payment is not completed yet.</p>}
      <Link to="/appointments">Back to my appointments</Link>
    </Layout>
  );
}
