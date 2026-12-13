/**
 * Nail Paradise By Darbs — Public AI Concierge Chatbot
 * Appears only on public user-facing pages (never on /admin/*).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('/admin')) return;

  const { client, isConfigured } = window.NP_SUPABASE || {};
  const { escapeHtml, formatPeso, getTodayLocalISO } = window.NP_UTILS || {};

  // Inject floating chat button + window
  const wrapper = document.createElement('div');
  wrapper.id = 'np-chatbot-root';
  wrapper.innerHTML = `
    <button type="button" id="np-chat-toggle" class="np-chat-fab" aria-label="Open Nail Paradise Assistant">
      <i class="bi bi-chat-dots-fill fs-4"></i>
    </button>

    <div id="np-chat-window" class="np-chat-window d-none" role="dialog" aria-label="Nail Paradise AI Assistant">
      <div class="np-chat-header">
        <div class="d-flex align-items-center gap-2">
          <img src="assets/brand/logo.jpg" alt="Logo" width="34" height="34" class="rounded-circle border border-warning object-fit-cover">
          <div>
            <div class="fw-semibold text-ivory small" style="line-height:1.1;">Darbs AI Concierge</div>
            <div class="text-rose-silver" style="font-size:0.68rem;">Online · Ask me anything</div>
          </div>
        </div>
        <button type="button" id="np-chat-close" class="btn-close btn-close-white btn-sm" aria-label="Close chat"></button>
      </div>

      <div id="np-chat-messages" class="np-chat-messages">
        <div class="np-msg np-msg-bot">
          Hi gorgeous! ✨ Welcome to <strong>Nail Paradise By Darbs</strong>. How can I help you today?
        </div>
      </div>

      <div id="np-chat-quick" class="np-chat-quick">
        <button type="button" class="np-quick-btn" data-q="Where to book?">Where to book?</button>
        <button type="button" class="np-quick-btn" data-q="What's the latest promo?">Latest promo?</button>
        <button type="button" class="np-quick-btn" data-q="What are your prices?">Prices?</button>
        <button type="button" class="np-quick-btn" data-q="Home service &amp; late policy?">Home service &amp; late?</button>
        <button type="button" class="np-quick-btn" data-q="Where is your studio?">Location?</button>
      </div>

      <form id="np-chat-form" class="np-chat-input-wrap">
        <input type="text" id="np-chat-input" class="form-control form-control-luxury form-control-sm" placeholder="Ask about booking, promos, prices..." autocomplete="off" required>
        <button type="submit" class="btn btn-gold btn-sm px-3"><i class="bi bi-send-fill"></i></button>
      </form>
    </div>
  `;
  document.body.appendChild(wrapper);

  const toggleBtn = document.getElementById('np-chat-toggle');
  const closeBtn = document.getElementById('np-chat-close');
  const chatWin = document.getElementById('np-chat-window');
  const messagesEl = document.getElementById('np-chat-messages');
  const chatForm = document.getElementById('np-chat-form');
  const chatInput = document.getElementById('np-chat-input');

  toggleBtn.addEventListener('click', () => {
    chatWin.classList.toggle('d-none');
    if (!chatWin.classList.contains('d-none')) chatInput.focus();
  });
  closeBtn.addEventListener('click', () => chatWin.classList.add('d-none'));

  function linkifyPages(html) {
    if (html.includes('<a ')) return html;
    return html
      .replace(/\b(Gallery\s*Page|Gallery)\b/gi, '<a href="gallery.html" class="text-gold fw-semibold">$1</a>')
      .replace(/\b(Book\s*Now\s*Page|Booking\s*Page)\b/gi, '<a href="booking.html" class="text-gold fw-semibold">$1</a>')
      .replace(/\b(Promotions?\s*Page)\b/gi, '<a href="promotions.html" class="text-gold fw-semibold">$1</a>')
      .replace(/\b(About\s*Page)\b/gi, '<a href="about.html" class="text-gold fw-semibold">$1</a>')
      .replace(/\b(Home\s*Page)\b/gi, '<a href="index.html" class="text-gold fw-semibold">$1</a>');
  }

  function appendMessage(html, isUser = false) {
    const div = document.createElement('div');
    div.className = `np-msg ${isUser ? 'np-msg-user' : 'np-msg-bot'}`;
    div.innerHTML = isUser ? html : linkifyPages(html);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  async function getBotReply(query) {
    const q = query.toLowerCase();

    if (q.includes('promo') || q.includes('offer') || q.includes('discount') || q.includes('sale')) {
      if (isConfigured && client) {
        const today = getTodayLocalISO();
        const { data } = await client
          .from('promotions')
          .select('title, discounted_price, original_price')
          .eq('is_active', true)
          .lte('start_date', today)
          .gte('end_date', today)
          .limit(3);

        if (data && data.length > 0) {
          const list = data.map((p) => `• <strong>${escapeHtml(p.title)}</strong> — ${formatPeso(p.discounted_price)} <span class="text-muted-warm text-decoration-line-through">${formatPeso(p.original_price)}</span>`).join('<br>');
          return `Here are our active promos:<br>${list}<br><a href="promotions.html" class="text-gold fw-semibold">View Promotions →</a>`;
        }
      }
      return `Check out our latest seasonal bundles on the <a href="promotions.html" class="text-gold fw-semibold">Promotions Page</a>!`;
    }

    if (q.includes('book') || q.includes('reserve') || q.includes('slot') || q.includes('schedule') || q.includes('appointment')) {
      return `You can reserve your slot online on our <a href="booking.html" class="text-gold fw-semibold">Booking Page</a>!<br>• Slots: <strong>9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM</strong><br>• Limit: <strong>4 clients/day</strong><br>• Just upload your nail inspo photo and Darbs will estimate your final price.`;
    }

    if (q.includes('price') || q.includes('how much') || q.includes('rate') || q.includes('softgel') || q.includes('gel') || q.includes('removal')) {
      return `Our base rates:<br>• <strong>Softgel Extension:</strong> ₱400 – ₱550<br>• <strong>Gel Polish:</strong> ₱280 – ₱380<br>• <strong>Nail Arts:</strong> ₱15 – ₱20<br>• <strong>Removal:</strong> ₱100 (My Work) / ₱150 (Foreign)<br><a href="booking.html" class="text-gold fw-semibold">Book &amp; Upload Inspo →</a>`;
    }

    if (q.includes('home') || q.includes('late') || q.includes('policy') || q.includes('fee')) {
      return `• <strong>Home Service:</strong> Available for an additional <strong>+₱100.00</strong> (you can type or pin your address on the map).<br>• <strong>Late Policy:</strong> 15-minute grace period; exceeding 15 mins incurs a <strong>+₱50.00</strong> fee.`;
    }

    if (q.includes('where') || q.includes('location') || q.includes('address') || q.includes('studio') || q.includes('contact') || q.includes('phone')) {
      return `📍 <strong>Studio Address:</strong> Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, 5200<br>📞 <strong>Phone:</strong> 09109666382<br>📧 <strong>Email:</strong> darbieparaiso15@gmail.com`;
    }

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query })
      });
      if (resp.ok) {
        const json = await resp.json();
        if (json.reply) return json.reply;
      }
    } catch {
      // Fallback if running without Vercel serverless
    }

    return `✨ Thanks for chatting with <strong>Darbs AI Concierge</strong>! You can <a href="booking.html" class="text-gold fw-semibold">book an appointment</a>, explore our <a href="gallery.html" class="text-gold fw-semibold">nail gallery</a>, or ask me anything!`;
  }

  async function handleUserQuery(text) {
    if (!text.trim()) return;
    appendMessage(escapeHtml(text), true);
    const typing = document.createElement('div');
    typing.className = 'np-msg np-msg-bot opacity-75';
    typing.textContent = 'Thinking...';
    messagesEl.appendChild(typing);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    const reply = await getBotReply(text);
    typing.remove();
    appendMessage(reply, false);
  }

  document.querySelectorAll('.np-quick-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleUserQuery(btn.dataset.q));
  });

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = chatInput.value.trim();
    if (!val) return;
    chatInput.value = '';
    handleUserQuery(val);
  });
});
