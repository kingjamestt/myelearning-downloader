/* =============================================================
   D' POPULAR GAME STORE — SITE CONFIGURATION
   -------------------------------------------------------------
   THIS IS THE ONLY FILE YOU NEED TO EDIT FOR CONTACT DETAILS.
   Replace every value marked  << CHANGE ME >>  with the real one.
   ============================================================= */

window.SITE_CONFIG = {
  /* ---------- Business identity ---------- */
  businessName: "D' Popular Game Store",
  tagline: "Games for every lime, every event, every age.",

  /* ---------- Contact ----------
     whatsapp: digits only, with country code, NO +, spaces or dashes.
     Trinidad & Tobago example: 1868XXXXXXX                            */
  whatsapp: "18680000000",            // << CHANGE ME >>
  phoneDisplay: "(868) 000-0000",     // << CHANGE ME >>
  email: "hello@example.com",         // << CHANGE ME >>
  instagram: "https://www.instagram.com/d_popular_game_store",

  /* ---------- Service details ---------- */
  serviceArea: "Trinidad & Tobago — delivery, setup and pickup available", // << CHANGE ME if wrong >>
  hours: "Mon – Sat, 9:00am – 7:00pm",   // << CHANGE ME >>
  minNoticeDays: 3,                       // how many days ahead bookings should be made
  deliveryNote: "Delivery, setup and collection can be added to any rental — just ask for a quote.",

  /* ---------- Booking form delivery ----------
     LEAVE formEndpoint AS "" and the form will send the booking straight to
     your WhatsApp (with an email fallback). Nothing else to set up.

     OPTIONAL: to also receive bookings as an email in your inbox, create a
     free form at https://formspree.io (or similar), then paste the endpoint
     URL below, e.g. "https://formspree.io/f/abcdwxyz".                     */
  formEndpoint: "",

  /* ---------- Currency shown next to quotes (prices are not listed) ---------- */
  currency: "TTD",
};
