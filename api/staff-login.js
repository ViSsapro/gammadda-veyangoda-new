export default function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const { username, password } = req.body || {};

  const validUser = process.env.STAFF_USER || "staff";
  const validPass = process.env.STAFF_PASS;

  if (!validPass) {
    return res
      .status(500)
      .json({ ok: false, error: "Server password is not configured." });
  }

  if (username === validUser && password === validPass) {
    return res.status(200).json({
      ok: true,
      token: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    });
  }

  return res
    .status(401)
    .json({ ok: false, error: "වැරදි Username හෝ Password ඇතුළත් කර ඇත." });
}