const express = require("express");
const path = require("path");

const app = express();

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/apply", async (req, res) => {
  try {
    const { name, phone, amount, consent } = req.body;

    if (!name || !phone || !amount || consent !== true) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields and consent."
      });
    }

    if (
      typeof name !== "string" ||
      typeof phone !== "string" ||
      !/^\+?[0-9\s-]{8,16}$/.test(phone) ||
      !/^\d{1,8}$/.test(String(amount)) ||
      Number(amount) < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid application details."
      });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      return res.status(500).json({
        success: false,
        message: "Notification service is not configured."
      });
    }

    const message =
      "NEW LOAN APPLICATION\n\n" +
      "Name: " + name.trim().slice(0, 80) + "\n" +
      "Phone: " + phone + "\n" +
      "Requested amount: " + amount + "\n\n" +
      "Applicant consented to data forwarding.";

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        })
      }
    );

    if (!telegramResponse.ok) {
      throw new Error("Telegram notification failed");
    }

    return res.json({
      success: true,
      message: "Your application has been submitted."
    });

  } catch (error) {
    console.error("Application submission error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Submission failed. Please try again later."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
