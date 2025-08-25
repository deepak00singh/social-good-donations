require("dotenv").config();
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") {
      return { statusCode: 405, body: "Method Not Allowed" };
    }

    const { amount, name, email } = JSON.parse(event.body || "{}");

    const cents = Math.round(Number(amount) * 100);
    if (!cents || cents < 50) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Minimum $0.50 required" }),
      };
    }

    // Debug logs (Netlify terminal me dikhte hain)
    console.log("Creating session for:", { name, email, cents });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Donation",
              description: `Donation from ${name || "Anonymous"} (${
                email || "no email"
              })`,
            },
            unit_amount: cents,
          },
          quantity: 1,
        },
      ],
      customer_email: email || undefined,
      success_url: `${
        process.env.URL || "http://localhost:8888"
      }/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${
        process.env.URL || "http://localhost:8888"
      }/cancel.html`,
    });

    console.log("Session created:", { id: session.id, hasUrl: !!session.url });

    return {
      statusCode: 200,
      body: JSON.stringify({ url: session.url }),
    };
  } catch (error) {
    console.error("Stripe error:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
