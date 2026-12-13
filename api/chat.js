const SYSTEM_PROMPT = `You are "Darbs AI Concierge", the warm, witty, luxury AI assistant for Nail Paradise By Darbs (a boutique nail salon in Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, Philippines).
Answer ANY question the user asks—even general knowledge, compliments, or random questions—naturally like a real AI, and when appropriate, tie it back lightly to Nail Paradise By Darbs. Keep replies concise (2-4 sentences).
Key salon facts:
- Booking: Online at /booking.html (4 clients/day max; slots: 9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM). Clients upload their nail inspo photo and Darbs estimates the final price.
- Base rates: Softgel Extension ₱400–₱550, Gel Polish ₱280–₱380, Nail Arts ₱15–₱20, Removal ₱100 (My Work) / ₱150 (Foreign).
- Home Service: +₱100.00. Late policy: 15-min grace period (+₱50.00 if exceeded).
- Contact: 09109666382, darbieparaiso15@gmail.com.`;

function smartFallbackReply(message) {
  const q = message.toLowerCase();
  if (/thank|thanks|ty|ganda|pretty|good|nice|love|amazing|cool|awesome/.test(q)) {
    return `Aww, thank you so much! ✨ We put a lot of love into Nail Paradise By Darbs—just like we do with every nail set. Want to <a href="booking.html" class="text-gold fw-semibold">book a session</a> or check out our <a href="gallery.html" class="text-gold fw-semibold">gallery</a>?`;
  }
  if (/^(hi|hello|hey|yo|good morning|good afternoon|good evening)/.test(q)) {
    return `Hey there, gorgeous! 💅✨ How's your day going? Ask me anything—about nails, our promos, or even random life questions!`;
  }
  if (q.includes('earth') && q.includes('round')) {
    return `Yes, the Earth is round (an oblate spheroid)! 🌍 Just like a perfectly shaped almond or coffin softgel tip—smooth from every angle. Speaking of which, ready for a fresh set?`;
  }
  if (q.includes('update') || q.includes('new')) {
    return `We're always adding fresh nail designs and seasonal promos! Keep an eye on our <a href="gallery.html" class="text-gold fw-semibold">Gallery</a> and <a href="promotions.html" class="text-gold fw-semibold">Promotions</a> page—or tell Darbs what design you're dreaming of on the <a href="booking.html" class="text-gold fw-semibold">Booking Page</a>.`;
  }
  if (q.includes('who are you') || q.includes('your name') || /\bai\b/.test(q)) {
    return `I'm the <strong>Darbs AI Concierge</strong> ✨—your virtual nail &amp; style assistant for Nail Paradise By Darbs. I can help you book, check rates, or chat about anything on your mind!`;
  }
  return `That's a great question! ✨ While I'm especially great at helping you with <strong>Nail Paradise By Darbs</strong> (like <a href="booking.html" class="text-gold fw-semibold">booking a slot</a>, <a href="promotions.html" class="text-gold fw-semibold">promos</a>, or nail care tips), feel free to ask me anything else!`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return res.status(200).json({ reply: smartFallbackReply(message), mode: 'smart-fallback', debug: 'GEMINI_API_KEY missing' });
  }

  try {
    const resp = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiKey
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: message }] }]
        })
      }
    );
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return res.status(200).json({
        reply: smartFallbackReply(message),
        mode: 'smart-fallback',
        debug: data?.error?.message || `HTTP ${resp.status}`
      });
    }
    return res.status(200).json({ reply: text, mode: 'gemini' });
  } catch (err) {
    return res.status(200).json({ reply: smartFallbackReply(message), mode: 'smart-fallback', debug: err.message });
  }
};
