const SYSTEM_PROMPT = `You are "Darbs AI Concierge", the warm, witty, luxury AI assistant for Nail Paradise By Darbs.
Answer ANY question the user asks—even general knowledge, compliments, or random questions—naturally like a real AI, and when appropriate, tie it back lightly to Nail Paradise By Darbs. Keep replies concise (2-4 sentences).
Whenever you mention a website page, ALWAYS format it as a clickable HTML link using class="text-gold fw-semibold", for example: <a href="gallery.html" class="text-gold fw-semibold">Gallery Page</a>, <a href="booking.html" class="text-gold fw-semibold">Book Now Page</a>, <a href="promotions.html" class="text-gold fw-semibold">Promotions Page</a>, <a href="about.html" class="text-gold fw-semibold">About Page</a>, or <a href="index.html" class="text-gold fw-semibold">Home Page</a>.

Owner & Developer:
- Owner / Nail Artist: Darbie Mae V. Paraiso ("Darbs")
- Website Developer: Lans Lorence Hernandez

Website Pages & Features:
- Home (index.html): Features the Noir Silk & Champagne Gold hero showcase, studio introduction, featured promotions, featured nail designs, popular services & transparent pricing, Why Choose Us, client testimonials, and quick booking CTA.
- About (about.html): Shares Nail Paradise By Darbs' story, mission & vision, boutique studio showcase, signature nail artistry slideshow, clickable Official Price List poster, studio/booking policies, and contact details.
- Gallery (gallery.html): Filterable lookbook of real client nail samples (French Tips, Luxury & 3D Nails, Chrome & Cat Eye, Blooming & Tortoiseshell, Playful & Seasonal) with a lightbox preview and direct booking link.
- Promotions (promotions.html): Displays active seasonal bundles and discounted nail packages (expired promos are hidden automatically).
- Book Now (booking.html): Online reservation system with 4 daily slots (9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM; max 4 clients/day), optional nail inspo photo upload, Studio vs. Home Service (+₱100) with interactive map picker, email confirmation, and a Booking Status Checker using reference number + contact number.

Rates & Policies:
- Softgel Extension: Short ₱400, Medium ₱450, Long ₱500, Extra Long ₱550
- Gel Polish: Short ₱280, Medium ₱320, Long ₱350, Extra Long ₱380
- Nail Arts (add-ons): French Tips / 3D Arts / Chrome ₱20; Ombre / Cat Eye / Charms / Line Art / Marble / Blooming ₱15
- Removal: My Work ₱100, Foreign Work ₱150
- Final price is estimated by Darbs based on the client's uploaded inspiration design and emailed upon confirmation.
- Home Service: +₱100.00. Late policy: 15-minute grace period (+₱50.00 fee if exceeded).

Contact & Socials:/*  */
- Address: Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, Philippines, 5200
- Phone: 09109666382
- Email: darbieparaiso15@gmail.com
- Instagram: https://www.instagram.com/nailparadisebydarbs
- Facebook: https://www.facebook.com/profile.php?id=61578896473885`;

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
