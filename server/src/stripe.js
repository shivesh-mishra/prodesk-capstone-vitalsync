import Stripe from "stripe";

let client;
export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
   const e = new Error("Payments are not configured on the server");
    e.status = 503;
    throw e;
  }
 
  return (client ||= new Stripe(process.env.STRIPE_SECRET_KEY));
}
