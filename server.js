const express = require('express');
const cors = require('cors');
const Stripe = require('stripe');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const STRIPES = {};
if (process.env.STRIPE_SECRET_1) STRIPES['stripe_1'] = Stripe(process.env.STRIPE_SECRET_1);
if (process.env.STRIPE_SECRET_2) STRIPES['stripe_2'] = Stripe(process.env.STRIPE_SECRET_2);
if (process.env.STRIPE_SECRET_3) STRIPES['stripe_3'] = Stripe(process.env.STRIPE_SECRET_3);
if (process.env.STRIPE_SECRET_4) STRIPES['stripe_4'] = Stripe(process.env.STRIPE_SECRET_4);
if (process.env.STRIPE_SECRET_5) STRIPES['stripe_5'] = Stripe(process.env.STRIPE_SECRET_5);

// ── CONFIG COMPTE 1 (Nymea Skin) ──
const VITRINE_URL_1    = process.env.VITRINE_URL    || 'https://nymea-skin.com/';
const STRIPE_BRAND_1   = process.env.STRIPE_BRAND   || 'Nymea Skin';
const SHOPIFY_DOMAIN_1 = process.env.SHOPIFY_DOMAIN || 'hp1eyk-7c.myshopify.com';

// ── CONFIG COMPTE 3 (Aureline Beaute) ──
const VITRINE_URL_3    = process.env.VITRINE_URL_3    || 'https://nuevaskinfrance.com/';
const STRIPE_BRAND_3   = process.env.STRIPE_BRAND_3   || 'Nuvea Skin';
const SHOPIFY_DOMAIN_3 = process.env.SHOPIFY_DOMAIN_3 || 'sjhkcp-d0.myshopify.com';

// ── CONFIG COMPTE 2 (Expire France) ──
const VITRINE_URL_2    = process.env.VITRINE_URL_2    || 'https://expire-france.com/';
const STRIPE_BRAND_2   = process.env.STRIPE_BRAND_2   || 'Expire France';
const SHOPIFY_DOMAIN_2 = process.env.SHOPIFY_DOMAIN_2 || 'urn6kv-wn.myshopify.com';

// ── CONFIG COMPTE 4 (Rosee Skins) ──
const VITRINE_URL_4    = process.env.VITRINE_URL_4    || 'https://rosee-skin.com/';
const STRIPE_BRAND_4   = process.env.STRIPE_BRAND_4   || 'Rosee Skins';
const SHOPIFY_DOMAIN_4 = process.env.SHOPIFY_DOMAIN_4 || 'mqneb8-fz.myshopify.com';

// ── CONFIG COMPTE 5 (Solea Cosmetiques) ──
const VITRINE_URL_5    = process.env.VITRINE_URL_5    || 'https://solea-cosmetiques.com/';
const STRIPE_BRAND_5   = process.env.STRIPE_BRAND_5   || 'Solea Cosmetiques';
const SHOPIFY_DOMAIN_5 = process.env.SHOPIFY_DOMAIN_5 || 'tr9ue2-my.myshopify.com';

// ── PRODUCT MAPPING ──
let PRODUCT_MAPPING_1 = {};
let PRODUCT_MAPPING_2 = {};
let PRODUCT_MAPPING_3 = {};
let PRODUCT_MAPPING_4 = {};
let PRODUCT_MAPPING_5 = {};
try { PRODUCT_MAPPING_1 = JSON.parse(process.env.PRODUCT_MAPPING   || '{}'); } catch(e) { console.error('Erreur PRODUCT_MAPPING:', e.message); }
try { PRODUCT_MAPPING_2 = JSON.parse(process.env.PRODUCT_MAPPING_2 || '{}'); } catch(e) { console.error('Erreur PRODUCT_MAPPING_2:', e.message); }
try { PRODUCT_MAPPING_3 = JSON.parse(process.env.PRODUCT_MAPPING_3 || '{}'); } catch(e) { console.error('Erreur PRODUCT_MAPPING_3:', e.message); }
try { PRODUCT_MAPPING_4 = JSON.parse(process.env.PRODUCT_MAPPING_4 || '{}'); } catch(e) { console.error('Erreur PRODUCT_MAPPING_4:', e.message); }
try { PRODUCT_MAPPING_5 = JSON.parse(process.env.PRODUCT_MAPPING_5 || '{}'); } catch(e) { console.error('Erreur PRODUCT_MAPPING_5:', e.message); }

function getConfig(stripeAccount) {
  if (stripeAccount === 'stripe_2') {
    return { vitrineUrl: VITRINE_URL_2, brand: STRIPE_BRAND_2, shopifyDomain: SHOPIFY_DOMAIN_2, mapping: PRODUCT_MAPPING_2 };
  }
  if (stripeAccount === 'stripe_3') {
    return { vitrineUrl: VITRINE_URL_3, brand: STRIPE_BRAND_3, shopifyDomain: SHOPIFY_DOMAIN_3, mapping: PRODUCT_MAPPING_3 };
  }
  if (stripeAccount === 'stripe_4') {
    return { vitrineUrl: VITRINE_URL_4, brand: STRIPE_BRAND_4, shopifyDomain: SHOPIFY_DOMAIN_4, mapping: PRODUCT_MAPPING_4 };
  }
  if (stripeAccount === 'stripe_5') {
    return { vitrineUrl: VITRINE_URL_5, brand: STRIPE_BRAND_5, shopifyDomain: SHOPIFY_DOMAIN_5, mapping: PRODUCT_MAPPING_5 };
  }
  return { vitrineUrl: VITRINE_URL_1, brand: STRIPE_BRAND_1, shopifyDomain: SHOPIFY_DOMAIN_1, mapping: PRODUCT_MAPPING_1 };
}

function getVitrineFromItems(items, productName, mapping) {
  const fallback = 'Soin Visage';
  if (items && items.length > 0) {
    return {
      vitrine: mapping[items[0].name] || fallback,
      allVitrine: items.map(i => mapping[i.name] || fallback).join(', ')
    };
  }
  const mapped = mapping[productName] || fallback;
  return { vitrine: mapped, allVitrine: mapped };
}

function generateFingerprint() {
  return Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
}
function generateGid() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return 'gid://shopify/PaymentSession/' + Array.from({length: 24}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
function generateGroup() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/';
  return Array.from({length: 20}, () => chars[Math.floor(Math.random() * chars.length)]).join('') + 'BCo=';
}

// ── PARCELTRACK ──
const TRACKFLOW_URL = 'https://www.parceltrackfr.com/webhook/orders/create?shop_id=2';

async function notifyParceltrack(email, customer, product) {
  try {
    const order = {
      id: Date.now(),
      email: email,
      shipping_address: { first_name: customer?.firstName || '', last_name: customer?.lastName || '' },
      customer: { first_name: customer?.firstName || '', last_name: customer?.lastName || '', email: email },
      line_items: [{ title: product?.name || '' }]
    };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const r = await fetch(TRACKFLOW_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
      signal: controller.signal
    });
    clearTimeout(timeout);
    const json = await r.json();
    if (json.tracking) return json.tracking;
  } catch(e) { console.error('Parceltrack error:', e.message); }
  return null;
}

const MOLLIE_API_KEY = process.env.MOLLIE_API_KEY || 'live_tnzj4rEsqTAHSJvWfFpG3QQjTzyzQg';
const SUMUP_SECRET_KEY = process.env.SUMUP_SECRET_KEY || 'sup_sk_DPUxWmxcBk6xeR96bdAGsA6F9itOwghbu';
const SUMUP_API_URL = 'https://api.sumup.com/v0.1';
const MOLLIE_API_URL = 'https://api.mollie.com/v2';
const REVOLUT_SECRET_KEY = process.env.REVOLUT_SECRET_KEY || '';
const REVOLUT_API_URL    = 'https://merchant.revolut.com/api/orders';
const STANCER_SECRET_KEY = process.env.STANCER_SECRET_KEY || '';
const STANCER_API_URL    = 'https://api.stancer.com/v2';
const SQUARE_ACCESS_TOKEN = process.env.SQUARE_ACCESS_TOKEN || '';
const SQUARE_LOCATION_ID  = process.env.SQUARE_LOCATION_ID || '';
const SQUARE_API_URL      = 'https://connect.squareup.com/v2';
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN || '';
const CHAT_ID        = process.env.CHAT_ID || '';
const CAP_DEFAUT     = parseFloat(process.env.CAP || '1000');

let state = {
  active_stripe: 'stripe_1',
  cap: CAP_DEFAUT,
  ca: { stripe_1: 0, stripe_2: 0, stripe_3: 0, stripe_4: 0, stripe_5: 0 },
  nb_commandes: { stripe_1: 0, stripe_2: 0, stripe_3: 0, stripe_4: 0, stripe_5: 0 },
  actif: true
};

async function sendTelegram(text, buttons = null) {
  if (!TELEGRAM_TOKEN || !CHAT_ID) return;
  try {
    const payload = { chat_id: CHAT_ID, text, parse_mode: 'HTML' };
    if (buttons) payload.reply_markup = { inline_keyboard: buttons };
    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
  } catch(e) { console.error('Telegram error:', e.message); }
}

async function answerCallback(id) {
  if (!TELEGRAM_TOKEN) return;
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/answerCallbackQuery`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: id })
    });
  } catch(e) {}
}

function formatStatus() {
  const ca1 = state.ca.stripe_1.toFixed(2).replace('.', ',');
  const ca2 = state.ca.stripe_2.toFixed(2).replace('.', ',');
  const caActif = state.ca[state.active_stripe];
  const pct = state.cap > 0 ? (caActif / state.cap * 100) : 0;
  const barre = '🟩'.repeat(Math.floor(pct / 10)) + '⬜'.repeat(10 - Math.floor(pct / 10));
  const ca3 = state.ca.stripe_3.toFixed(2).replace('.', ',');
  const ca4 = state.ca.stripe_4.toFixed(2).replace('.', ',');
  const ca5 = state.ca.stripe_5.toFixed(2).replace('.', ',');
  return `📊 <b>Dashboard Checkout</b>\n\nStatut : ${state.actif ? '✅ ACTIF' : '🔴 COUPÉ'}\nCompte actif : <b>${state.active_stripe}</b>\n\n💳 Compte 1 (Nymea) : <b>${ca1}€</b> (${state.nb_commandes.stripe_1} cmd)\n💳 Compte 2 (Expire) : <b>${ca2}€</b> (${state.nb_commandes.stripe_2} cmd)\n💳 Compte 3 (Nuvea) : <b>${ca3}€</b> (${state.nb_commandes.stripe_3} cmd)\n💳 Compte 4 (Rosee Skins) : <b>${ca4}€</b> (${state.nb_commandes.stripe_4} cmd)\n💳 Compte 5 (Solea) : <b>${ca5}€</b> (${state.nb_commandes.stripe_5} cmd)\n\n📈 CA actif : <b>${caActif.toFixed(2).replace('.', ',')}€</b> / ${state.cap}€\n${barre} ${pct.toFixed(0)}%`;
}

function getDashboardButtons() {
  return [
    [{ text: state.actif ? '🔴 Couper' : '✅ Activer', callback_data: 'toggle' }, { text: '📊 Statut', callback_data: 'status' }],
    [{ text: '➕ Cap +500€', callback_data: 'cap_plus' }, { text: '➖ Cap -500€', callback_data: 'cap_moins' }],
    [{ text: '🔄 Reset CA', callback_data: 'reset_ca' }, { text: '🔀 Switch Compte', callback_data: 'switch_menu' }]
  ];
}

function getSwitchButtons() {
  return [
    [
      { text: state.active_stripe === 'stripe_1' ? '✅ Nymea Skin' : '💳 Nymea Skin', callback_data: 'switch_stripe_1' },
      { text: state.active_stripe === 'stripe_2' ? '✅ Expire France' : '💳 Expire France', callback_data: 'switch_stripe_2' }
    ],
    [
      { text: state.active_stripe === 'stripe_3' ? '✅ Nuvea Skin' : '💳 Nuvea Skin', callback_data: 'switch_stripe_3' },
      { text: state.active_stripe === 'stripe_4' ? '✅ Rosee Skins' : '💳 Rosee Skins', callback_data: 'switch_stripe_4' }
    ],
    [
      { text: state.active_stripe === 'stripe_5' ? '✅ Solea Cosmetiques' : '💳 Solea Cosmetiques', callback_data: 'switch_stripe_5' }
    ],
    [{ text: '« Retour', callback_data: 'status' }]
  ];
}

app.post('/telegram', async (req, res) => {
  const update = req.body;
  res.sendStatus(200);
  if (update.message) {
    const text = update.message.text || '';
    if (text === '/start' || text === '/status') await sendTelegram(formatStatus(), getDashboardButtons());
    else if (text === '/switch') await sendTelegram('🔀 <b>Choisir le compte :</b>', getSwitchButtons());
    else if (text.startsWith('/cap ')) {
      const val = parseFloat(text.split(' ')[1]);
      if (!isNaN(val)) { state.cap = val; await sendTelegram(`✅ Cap mis à jour : <b>${val}€</b>`); }
      else await sendTelegram('❌ Format : /cap 2000');
    } else if (text === '/ping') await sendTelegram('🟢 Checkout en ligne !');
    else if (text === '/aide') await sendTelegram('📖 <b>Commandes :</b>\n\n/status — Dashboard\n/switch — Changer compte\n/cap MONTANT — Définir cap\n/ping — Vérifier\n/aide — Aide');
  } else if (update.callback_query) {
    const cb = update.callback_query;
    await answerCallback(cb.id);
    const data = cb.data;
    if (data === 'toggle') { state.actif = !state.actif; await sendTelegram(state.actif ? '✅ Checkout ACTIVÉ' : '🔴 Checkout COUPÉ', getDashboardButtons()); }
    else if (data === 'status') await sendTelegram(formatStatus(), getDashboardButtons());
    else if (data === 'cap_plus') { state.cap += 500; await sendTelegram(`➕ Cap augmenté à <b>${state.cap}€</b>`); }
    else if (data === 'cap_moins') { state.cap = Math.max(0, state.cap - 500); await sendTelegram(`➖ Cap réduit à <b>${state.cap}€</b>`); }
    else if (data === 'reset_ca') { state.ca = { stripe_1: 0, stripe_2: 0, stripe_3: 0, stripe_4: 0, stripe_5: 0 }; state.nb_commandes = { stripe_1: 0, stripe_2: 0, stripe_3: 0, stripe_4: 0, stripe_5: 0 }; await sendTelegram('🔄 CA remis à zéro'); }
    else if (data === 'switch_menu') await sendTelegram('🔀 <b>Choisir le compte :</b>', getSwitchButtons());
    else if (data === 'switch_stripe_1') { state.active_stripe = 'stripe_1'; await sendTelegram('🔀 Basculé sur <b>Nymea Skin</b>', getDashboardButtons()); }
    else if (data === 'switch_stripe_2') { state.active_stripe = 'stripe_2'; await sendTelegram('🔀 Basculé sur <b>Expire France</b>', getDashboardButtons()); }
    else if (data === 'switch_stripe_3') { state.active_stripe = 'stripe_3'; await sendTelegram('🔀 Basculé sur <b>Nuvea Skin</b>', getDashboardButtons()); }
    else if (data === 'switch_stripe_4') { state.active_stripe = 'stripe_4'; await sendTelegram('🔀 Basculé sur <b>Rosee Skins</b>', getDashboardButtons()); }
    else if (data === 'switch_stripe_5') { state.active_stripe = 'stripe_5'; await sendTelegram('🔀 Basculé sur <b>Solea Cosmetiques</b>', getDashboardButtons()); }
  }
});

// ── STRIPE ──
app.post('/pay', async (req, res) => {
  if (!state.actif) return res.json({ error: 'Le checkout est temporairement indisponible.' });
  const { payment_method_id, amount, currency, email, customer, product } = req.body;
  if (!payment_method_id || !amount || !email) return res.json({ error: 'Données manquantes.' });

  const stripeAccount = state.active_stripe;
  const stripe = STRIPES[stripeAccount];
  if (!stripe) return res.json({ error: 'Stripe non configuré.' });
  const cfg = getConfig(stripeAccount);

  try {
    let stripeCustomerId;
    try {
      const existing = await stripe.customers.list({ email, limit: 1 });
      if (existing.data.length > 0) {
        stripeCustomerId = existing.data[0].id;
      } else {
        const nc = await stripe.customers.create({
          email,
          name: `${customer?.firstName || ''} ${customer?.lastName || ''}`.trim(),
          address: { line1: customer?.address || '', city: customer?.city || '', postal_code: customer?.zip || '', country: customer?.country || 'FR' }
        });
        stripeCustomerId = nc.id;
      }
    } catch(e) { console.error('Customer error:', e.message); }

    const productName = product?.name || 'Commande';
    const items = product?.items || [];
    const mapping = getVitrineFromItems(items, productName, cfg.mapping);
    const descriptor = cfg.brand.toUpperCase().replace(/[^A-Z0-9 ]/g, '').substring(0, 22);

    const shopifyMeta = {
      billing_address_city: customer?.city || '',
      billing_address_country: customer?.country || 'FR',
      billing_address_family_name: customer?.lastName || '',
      billing_address_given_name: customer?.firstName || '',
      billing_address_line1: customer?.address || '',
      billing_address_line2: '',
      billing_address_postal_code: customer?.zip || '',
      client_accept_language: 'fr-FR',
      customer_email: email,
      customer_locale: 'fr-FR',
      merchant_locale: 'fr-FR',
      payment_data_fingerprint: generateFingerprint(),
      proposed_at: new Date().toISOString(),
      shopify_group: generateGroup(),
      shopify_payment_session: generateGid(),
      shopify_payment_type: 'card',
      shopify_shop_domain: cfg.shopifyDomain,
      transaction_reason: 'none',
      vault_status: 'none'
    };

    const paymentIntent = await stripe.paymentIntents.create({
      amount, currency: currency || 'eur',
      payment_method: payment_method_id,
      description: shopifyMeta.shopify_payment_session,
      statement_descriptor_suffix: descriptor,
      receipt_email: email,
      customer: stripeCustomerId,
      confirm: true,
      return_url: cfg.vitrineUrl,
      shipping: {
        name: `${customer?.firstName || ''} ${customer?.lastName || ''}`.trim(),
        address: { line1: customer?.address || '', city: customer?.city || '', postal_code: customer?.zip || '', country: customer?.country || 'FR' }
      },
      metadata: shopifyMeta
    });

    if (paymentIntent.status === 'requires_action') {
      return res.json({ requires_action: true, client_secret: paymentIntent.client_secret, payment_intent_id: paymentIntent.id, stripe_account: stripeAccount });
    }

    if (paymentIntent.status === 'succeeded') {
      const montant = amount / 100;
      state.ca[stripeAccount] += montant;
      state.nb_commandes[stripeAccount] += 1;
      const pct = state.cap > 0 ? (state.ca[stripeAccount] / state.cap * 100) : 0;
      const trackingNum = await notifyParceltrack(email, customer, product);
      let msg = `💳 <b>Nouveau paiement !</b>\n\n👤 ${customer?.firstName || ''} ${customer?.lastName || ''}\n📧 ${email}\n💰 ${montant.toFixed(2).replace('.', ',')}€\n📦 ${productName}${product?.variant ? ' — ' + product.variant : ''}\n🏦 ${cfg.brand}${req.body.site ? `\n🌐 ${req.body.site}` : ''}${trackingNum ? `\n📬 Suivi : <b>${trackingNum}</b>` : ''}\n\n📊 CA : <b>${state.ca[stripeAccount].toFixed(2).replace('.', ',')}€</b> / ${state.cap}€ (${pct.toFixed(0)}%)`;
      let buttons = null;
      if (pct >= 90 && pct < 100) { msg += '\n\n⚠️ <b>90% du cap atteint !</b>'; buttons = [[{ text: '➕ Cap', callback_data: 'cap_plus' }, { text: '🔀 Switch', callback_data: 'switch_menu' }]]; }
      else if (pct >= 100) { msg += '\n\n🔴 <b>CAP ATTEINT !</b>'; buttons = [[{ text: '🔴 Couper', callback_data: 'toggle' }, { text: '➕ Cap', callback_data: 'cap_plus' }], [{ text: '🔀 Switch', callback_data: 'switch_menu' }]]; }
      await sendTelegram(msg, buttons);
      return res.json({ success: true });
    }
    return res.json({ error: 'Paiement non finalisé.' });
  } catch (err) {
    console.error('Stripe error:', err.message);
    return res.json({ error: err.message });
  }
});

app.post('/confirm', async (req, res) => {
  const { payment_intent_id, stripe_account, amount, email, customer, product } = req.body;
  if (!payment_intent_id || !stripe_account) return res.json({ error: 'Données manquantes.' });
  const stripe = STRIPES[stripe_account];
  if (!stripe) return res.json({ error: 'Stripe non configuré.' });
  const cfg = getConfig(stripe_account);
  try {
    const pi = await stripe.paymentIntents.retrieve(payment_intent_id);
    if (pi.status === 'succeeded') {
      const montant = (amount || pi.amount) / 100;
      state.ca[stripe_account] += montant;
      state.nb_commandes[stripe_account] += 1;
      const pct = state.cap > 0 ? (state.ca[stripe_account] / state.cap * 100) : 0;
      const trackingNum = await notifyParceltrack(email, customer, product);
      await sendTelegram(`💳 <b>Paiement 3DS confirmé !</b>\n\n👤 ${customer?.firstName || ''} ${customer?.lastName || ''}\n📧 ${email}\n💰 ${montant.toFixed(2).replace('.', ',')}€\n📦 ${product?.name || ''}${product?.variant ? ' — ' + product.variant : ''}\n🏦 ${cfg.brand}${req.body.site ? `\n🌐 ${req.body.site}` : ''}${trackingNum ? `\n📬 Suivi : <b>${trackingNum}</b>` : ''}\n\n📊 CA : <b>${state.ca[stripe_account].toFixed(2).replace('.', ',')}€</b> / ${state.cap}€ (${pct.toFixed(0)}%)`);
      return res.json({ success: true });
    }
    return res.json({ error: 'Paiement 3DS non confirmé.' });
  } catch (err) {
    console.error('Confirm error:', err.message);
    return res.json({ error: err.message });
  }
});

// ── SUMUP ──
app.post('/sumup/create-checkout', async (req, res) => {
  if (!state.actif) return res.json({ error: 'Le checkout est temporairement indisponible.' });
  if (!SUMUP_SECRET_KEY) return res.json({ error: 'SumUp non configuré.' });
  const { amount, currency, email, customer, product } = req.body;
  if (!amount) return res.json({ error: 'Données manquantes.' });
  const cfg = getConfig(state.active_stripe);
  try {
    const montant = (parseInt(amount) / 100).toFixed(2);
    const checkoutRef = 'CHK-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    const body = {
      checkout_reference: checkoutRef,
      amount: parseFloat(montant),
      currency: (currency || 'EUR').toUpperCase(),
      merchant_code: 'MEB1C5EW',
      description: product?.name || 'Commande',
      return_url: cfg.vitrineUrl
    };
    const response = await fetch(SUMUP_API_URL + '/checkouts', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + SUMUP_SECRET_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const result = await response.json();
    if (!response.ok) return res.json({ error: result.message || JSON.stringify(result) });
    return res.json({ checkout_id: result.id, checkout_ref: checkoutRef });
  } catch (err) { return res.json({ error: err.message }); }
});

app.post('/sumup/confirm', async (req, res) => {
  const { checkout_id, amount, email, customer, product } = req.body;
  if (!checkout_id || !SUMUP_SECRET_KEY) return res.json({ error: 'Données manquantes.' });
  try {
    const response = await fetch(SUMUP_API_URL + '/checkouts/' + checkout_id, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + SUMUP_SECRET_KEY }
    });
    const checkout = await response.json();
    if (checkout.status === 'PAID') {
      const montant = parseFloat(amount || 0) / 100;
      const trackingNum = await notifyParceltrack(email, customer, product);
      await sendTelegram(`🟠 <b>Nouveau paiement SumUp !</b>

👤 ${customer?.firstName || ''} ${customer?.lastName || ''}
📧 ${email || ''}
💰 ${montant.toFixed(2).replace('.', ',')}€
📦 ${product?.name || ''}${trackingNum ? `
📬 Suivi : <b>${trackingNum}</b>` : ''}`);
      return res.json({ success: true });
    }
    return res.json({ error: 'Statut SumUp : ' + checkout.status });
  } catch (err) { return res.json({ error: err.message }); }
});

// ── MOLLIE ──
app.post('/mollie/create-payment', async (req, res) => {
  if (!state.actif) return res.json({ error: 'Le checkout est temporairement indisponible.' });
  if (!MOLLIE_API_KEY) return res.json({ error: 'Mollie non configuré.' });
  const { amount, currency, email, customer, product } = req.body;
  if (!amount) return res.json({ error: 'Données manquantes.' });
  const cfg = getConfig(state.active_stripe);
  try {
    const montant = (parseInt(amount) / 100).toFixed(2);
    const body = {
      amount: { currency: (currency || 'EUR').toUpperCase(), value: montant },
      description: product?.name || 'Commande',
      redirectUrl: 'https://la-belle-meche.com/',
      webhookUrl: '',
      embed: true,
      metadata: { email: email || '', customer: JSON.stringify(customer || {}), product: JSON.stringify(product || {}) }
    };
    const response = await fetch(MOLLIE_API_URL + '/payments', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + MOLLIE_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const result = await response.json();
    if (!response.ok) return res.json({ error: result.detail || JSON.stringify(result) });
    return res.json({ payment_id: result.id, checkout_url: result._links.checkout.href });
  } catch (err) { return res.json({ error: err.message }); }
});

app.post('/mollie/confirm', async (req, res) => {
  const { payment_id, amount, email, customer, product } = req.body;
  if (!payment_id || !MOLLIE_API_KEY) return res.json({ error: 'Données manquantes.' });
  try {
    const response = await fetch(MOLLIE_API_URL + '/payments/' + payment_id, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + MOLLIE_API_KEY }
    });
    const payment = await response.json();
    if (payment.status === 'paid') {
      const montant = parseFloat(amount || 0) / 100;
      const trackingNum = await notifyParceltrack(email, customer, product);
      await sendTelegram(`💙 <b>Nouveau paiement Mollie !</b>

👤 ${customer?.firstName || ''} ${customer?.lastName || ''}
📧 ${email || ''}
💰 ${montant.toFixed(2).replace('.', ',')}€
📦 ${product?.name || ''}${trackingNum ? `
📬 Suivi : <b>${trackingNum}</b>` : ''}`);
      return res.json({ success: true });
    }
    return res.json({ error: 'Statut Mollie : ' + payment.status });
  } catch (err) { return res.json({ error: err.message }); }
});

// ── REVOLUT ──
app.post('/revolut/create-order', async (req, res) => {
  if (!state.actif) return res.json({ error: 'Le checkout est temporairement indisponible.' });
  if (!REVOLUT_SECRET_KEY) return res.json({ error: 'Revolut non configuré.' });
  const { amount, currency, email, customer } = req.body;
  if (!amount) return res.json({ error: 'Données manquantes.' });
  const cfg = getConfig(state.active_stripe);
  try {
    const body = { amount: parseInt(amount), currency: (currency || 'EUR').toUpperCase(), description: cfg.vitrineUrl };
    if (email) {
      body.customer = { email };
      const fullName = ((customer?.firstName || '') + ' ' + (customer?.lastName || '')).trim();
      if (fullName) body.customer.full_name = fullName;
    }
    const response = await fetch(REVOLUT_API_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${REVOLUT_SECRET_KEY}`, 'Content-Type': 'application/json', 'Revolut-Api-Version': '2024-09-01' },
      body: JSON.stringify(body)
    });
    const responseText = await response.text();
    let order;
    try { order = JSON.parse(responseText); } catch(e) { return res.json({ error: 'Réponse Revolut invalide' }); }
    if (!response.ok) return res.json({ error: order.message || order.error_message || JSON.stringify(order) });
    return res.json({ token: order.token, order_id: order.id });
  } catch (err) { return res.json({ error: err.message }); }
});

app.post('/revolut/confirm', async (req, res) => {
  const { order_id, amount, email, customer, product } = req.body;
  if (!order_id || !REVOLUT_SECRET_KEY) return res.json({ error: 'Données manquantes.' });
  try {
    const response = await fetch(`${REVOLUT_API_URL}/${order_id}`, {
      method: 'GET', headers: { 'Authorization': `Bearer ${REVOLUT_SECRET_KEY}`, 'Revolut-Api-Version': '2024-09-01' }
    });
    const order = await response.json();
    if (order.state === 'COMPLETED') {
      const montant = (amount || order.order_amount?.value || 0) / 100;
      const trackingNum = await notifyParceltrack(email, customer, product);
      await sendTelegram(`💚 <b>Nouveau paiement Revolut !</b>\n\n👤 ${customer?.firstName || ''} ${customer?.lastName || ''}\n📧 ${email}\n💰 ${montant.toFixed(2).replace('.', ',')}€\n📦 ${product?.name || ''}${trackingNum ? `\n📬 Suivi : <b>${trackingNum}</b>` : ''}`);
      return res.json({ success: true });
    }
    return res.json({ error: `Statut Revolut : ${order.state}` });
  } catch (err) { return res.json({ error: err.message }); }
});

// ── STANCER ──
app.post('/stancer/create-payment', async (req, res) => {
  if (!state.actif) return res.json({ error: 'Le checkout est temporairement indisponible.' });
  if (!STANCER_SECRET_KEY) return res.json({ error: 'Stancer non configuré.' });
  const { amount, currency } = req.body;
  if (!amount) return res.json({ error: 'Données manquantes.' });
  const cfg = getConfig(state.active_stripe);
  try {
    const authToken = Buffer.from(STANCER_SECRET_KEY + ':').toString('base64');
    const body = { amount: parseInt(amount), currency: (currency || 'EUR').toLowerCase(), description: ' ', return_url: cfg.vitrineUrl };
    const response = await fetch(STANCER_API_URL + '/payment_intents/', {
      method: 'POST', headers: { 'Authorization': 'Basic ' + authToken, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const responseText = await response.text();
    let payment;
    try { payment = JSON.parse(responseText); } catch(e) { return res.json({ error: 'Réponse Stancer invalide' }); }
    if (!response.ok) return res.json({ error: payment.message || JSON.stringify(payment) });
    return res.json({ payment_id: payment.id, iframe_url: (payment.url || ('https://payment.stancer.com/payment_intents/' + payment.id)) + '?lang=fr-fr' });
  } catch (err) { return res.json({ error: err.message }); }
});

app.post('/stancer/confirm', async (req, res) => {
  const { payment_id, amount, email, customer, product } = req.body;
  if (!payment_id || !STANCER_SECRET_KEY) return res.json({ error: 'Données manquantes.' });
  try {
    const authToken = Buffer.from(STANCER_SECRET_KEY + ':').toString('base64');
    const response = await fetch(STANCER_API_URL + '/payment_intents/' + payment_id, {
      method: 'GET', headers: { 'Authorization': 'Basic ' + authToken }
    });
    const payment = await response.json();
    if (payment.status === 'captured' || payment.status === 'authorized') {
      const montant = (amount || 0) / 100;
      const trackingNum = await notifyParceltrack(email, customer, product);
      await sendTelegram(`🔵 <b>Nouveau paiement Stancer !</b>\n\n👤 ${customer?.firstName || ''} ${customer?.lastName || ''}\n📧 ${email || ''}\n💰 ${montant.toFixed(2).replace('.', ',')}€\n📦 ${product?.name || ''}${trackingNum ? `\n📬 Suivi : <b>${trackingNum}</b>` : ''}`);
      return res.json({ success: true });
    }
    return res.json({ error: 'Statut Stancer : ' + payment.status });
  } catch (err) { return res.json({ error: err.message }); }
});

// ── SQUARE ──
app.post('/square/create-payment', async (req, res) => {
  if (!state.actif) return res.json({ error: 'Le checkout est temporairement indisponible.' });
  if (!SQUARE_ACCESS_TOKEN) return res.json({ error: 'Square non configuré.' });
  const { source_id, amount, currency, email, customer, product } = req.body;
  if (!source_id || !amount) return res.json({ error: 'Données manquantes.' });
  const cfg = getConfig(state.active_stripe);
  try {
    const body = {
      idempotency_key: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      source_id,
      amount_money: { amount: parseInt(amount), currency: (currency || 'EUR').toUpperCase() },
      location_id: SQUARE_LOCATION_ID,
      note: process.env.SQUARE_VITRINE_URL || cfg.vitrineUrl,
      buyer_email_address: email || undefined
    };
    if (customer?.firstName) {
      body.billing_address = { first_name: customer.firstName, last_name: customer.lastName || '', address_line_1: customer.address || '', locality: customer.city || '', postal_code: customer.zip || '', country: customer.country || 'FR' };
    }
    const response = await fetch(SQUARE_API_URL + '/payments', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + SQUARE_ACCESS_TOKEN, 'Content-Type': 'application/json', 'Square-Version': '2024-01-18' },
      body: JSON.stringify(body)
    });
    const responseText = await response.text();
    let result;
    try { result = JSON.parse(responseText); } catch(e) { return res.json({ error: 'Réponse Square invalide' }); }
    if (!response.ok) return res.json({ error: result.errors ? result.errors.map(e => e.detail).join(', ') : JSON.stringify(result) });
    const payment = result.payment;
    if (payment.status === 'COMPLETED') {
      const montant = parseInt(amount) / 100;
      const trackingNum = await notifyParceltrack(email, customer, product);
      await sendTelegram(`💜 <b>Nouveau paiement Square !</b>\n\n👤 ${customer?.firstName || ''} ${customer?.lastName || ''}\n📧 ${email || ''}\n💰 ${montant.toFixed(2).replace('.', ',')}€\n📦 ${product?.name || ''}${req.body.site ? `\n🌐 ${req.body.site}` : ''}${trackingNum ? `\n📬 Suivi : <b>${trackingNum}</b>` : ''}`);
      return res.json({ success: true });
    }
    if (payment.status === 'FAILED') return res.json({ error: 'Paiement Square refusé.' });
    return res.json({ error: 'Statut Square : ' + payment.status });
  } catch (err) { return res.json({ error: err.message }); }
});

// ── RESET MINUIT + RÉSUMÉ 20H ──
function scheduleDaily() {
  const now = new Date();
  const minuit = new Date(now); minuit.setHours(24, 0, 0, 0);
  setTimeout(async () => {
    state.ca = { stripe_1: 0, stripe_2: 0, stripe_3: 0, stripe_4: 0, stripe_5: 0 };
    state.nb_commandes = { stripe_1: 0, stripe_2: 0, stripe_3: 0, stripe_4: 0, stripe_5: 0 };
    await sendTelegram('🔄 <b>Reset automatique à minuit !</b>\n\nNouvelle journée, CA remis à zéro.');
    scheduleDaily();
  }, minuit - now);
  const vingtH = new Date(now); vingtH.setHours(20, 0, 0, 0);
  if (vingtH <= now) vingtH.setDate(vingtH.getDate() + 1);
  setTimeout(async () => {
    const total = (state.ca.stripe_1 + state.ca.stripe_2 + state.ca.stripe_3 + state.ca.stripe_4 + state.ca.stripe_5).toFixed(2).replace('.', ',');
    const nbTotal = state.nb_commandes.stripe_1 + state.nb_commandes.stripe_2 + state.nb_commandes.stripe_3 + state.nb_commandes.stripe_4 + state.nb_commandes.stripe_5;
    const panier = nbTotal > 0 ? ((state.ca.stripe_1 + state.ca.stripe_2 + state.ca.stripe_3 + state.ca.stripe_4 + state.ca.stripe_5) / nbTotal).toFixed(2).replace('.', ',') : '0,00';
    await sendTelegram(`📈 <b>Résumé du jour</b>\n\n🛒 Commandes : <b>${nbTotal}</b>\n💰 CA total : <b>${total}€</b>\n💳 Nymea : ${state.ca.stripe_1.toFixed(2).replace('.', ',')}€\n💳 Expire : ${state.ca.stripe_2.toFixed(2).replace('.', ',')}€\n💳 Nuvea : ${state.ca.stripe_3.toFixed(2).replace('.', ',')}€\n💳 Rosee Skins : ${state.ca.stripe_4.toFixed(2).replace('.', ',')}€\n💳 Solea : ${state.ca.stripe_5.toFixed(2).replace('.', ',')}€\n🧾 Panier moyen : <b>${panier}€</b>\n\nBonne journée ! 💪`);
  }, vingtH - now);
}

scheduleDaily();

const STRIPE_PK_1 = process.env.STRIPE_PK_1 || 'pk_live_51TRgYC0p49bIce9ceSYUum45omRXTlSdHQma2oA6HcqCpPK8MFpTHp5RasEYmaz60jqbvwr8ojhwPKfN6Ac5ffoq00C0OuHWNy';
const STRIPE_PK_2 = process.env.STRIPE_PK_2 || 'pk_live_51TR7qgB28r36nkf8wWJLKaLRnxbaqgJKtrrdWT6ytuP8NwomJncXQgcPKpVHiacW7QL5KW9pfC7xby68C9v1dVny00mhZTPn8P';
const STRIPE_PK_3 = process.env.STRIPE_PK_3 || 'pk_live_51TX0mJPcYiylQ1iPgaYaYfpoyEQV9NuZ9yNLZlmBKgKrJz51f7AKQmMWAonqXNubfGIFq4N2rBZR4qqyXTxb8xOO00O27QeSLD';
const STRIPE_PK_4 = process.env.STRIPE_PK_4 || 'pk_live_51TaSqgRo64tDqe7XHyEvCLcIQkulryD3zFsBsmYu4PHrtiKWlxMogW4cMS0z9lPpvSai0WIQF3mTcuKrYnZfP1OV00SLQdFwZ4';
const STRIPE_PK_5 = process.env.STRIPE_PK_5 || 'pk_live_51TaTMoPxINsnU13lGWVCdfcEjKyCHtbIyvH0CiE2H71Y40c9Gji5abIVh5dJaSHJh3R7FImk7G5h2gfPLEVG1C0f00zI4h4bP4';

app.get('/config', (req, res) => {
  const pk = state.active_stripe === 'stripe_5' ? STRIPE_PK_5 : state.active_stripe === 'stripe_4' ? STRIPE_PK_4 : state.active_stripe === 'stripe_3' ? STRIPE_PK_3 : state.active_stripe === 'stripe_2' ? STRIPE_PK_2 : STRIPE_PK_1;
  res.json({ stripe_key: pk });
});

app.get('/en', (req, res) => res.sendFile(path.join(__dirname, 'checkout-en.html')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'checkout.html')));
app.get('/health', (req, res) => res.json({ ok: true, actif: state.actif }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`✅ Checkout server on port ${PORT}`);
  console.log(`Compte 1: ${VITRINE_URL_1} | ${SHOPIFY_DOMAIN_1}`);
  console.log(`Compte 2: ${VITRINE_URL_2} | ${SHOPIFY_DOMAIN_2}`);
  console.log(`Mapping 1: ${Object.keys(PRODUCT_MAPPING_1).length} produits`);
  console.log(`Mapping 2: ${Object.keys(PRODUCT_MAPPING_2).length} produits`);
  console.log(`Parceltrack URL: ${TRACKFLOW_URL}`);
  await sendTelegram('🚀 <b>Checkout démarré !</b>\n\nTape /status pour voir le dashboard.');
});
