// ================= shared drawings =================
// Small drawings any mode can use, all on a 100 x 100 box. (The foods above, FOODS, are the same size.)
const ART = {
  carrot:
    '<path d="M30 30C22 18 16 12 10 12C14 18 20 24 26 32" fill="#4caf50"/><path d="M30 28C30 14 28 6 22 2C22 10 24 20 28 30" fill="#3d9a40"/><path d="M32 30C42 20 50 16 56 18C50 22 42 28 36 34" fill="#5cbf5f"/><path d="M26 30C36 22 50 26 56 36L88 86C90 92 84 94 80 90L28 48C20 42 20 34 26 30Z" fill="#ff8c2a"/><path d="M40 40l7 -4M50 52l7 -5M60 62l6 -5M70 73l5 -4M36 50l-5 3M48 62l-5 3M62 74l-4 3" stroke="#e0700f" stroke-width="3" stroke-linecap="round"/>',
  tomato:
    '<circle cx="50" cy="56" r="34" fill="#e63946"/><path d="M28 34C34 26 44 24 50 26" stroke="#ff8a93" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/><path d="M50 22L56 32L68 30L60 38L66 48L54 42L50 52L46 42L34 48L40 38L32 30L44 32Z" fill="#2e9e4f"/><path d="M50 26V12" stroke="#2e7d32" stroke-width="5" stroke-linecap="round"/>',
  broccoli:
    '<path d="M42 56H58L62 94H38Z" fill="#9ccc65"/><path d="M50 62L40 52M50 70L60 58" stroke="#9ccc65" stroke-width="7" stroke-linecap="round"/><g fill="#2e7d32"><circle cx="30" cy="44" r="16"/><circle cx="50" cy="32" r="20"/><circle cx="70" cy="44" r="16"/><circle cx="40" cy="54" r="12"/><circle cx="60" cy="54" r="12"/></g><g fill="#43a047"><circle cx="44" cy="26" r="6"/><circle cx="26" cy="40" r="5"/><circle cx="66" cy="38" r="6"/><circle cx="54" cy="44" r="5"/></g>',
  corn:
    '<path d="M50 96C26 80 22 50 30 30C34 50 42 66 50 74Z" fill="#66bb6a"/><path d="M50 96C74 80 78 50 70 30C66 50 58 66 50 74Z" fill="#4caf50"/><ellipse cx="50" cy="44" rx="17" ry="38" fill="#ffd54f"/>' +
    [...Array(7)]
      .map((_, r) =>
        [...Array(3)]
          .map((_, c) => `<circle cx="${42 + c * 8}" cy="${16 + r * 9}" r="3.4" fill="#f9b800"/>`)
          .join('')
      )
      .join('') +
    '<path d="M50 96C38 84 34 72 36 62C42 72 46 80 50 84Z" fill="#81c784"/>',
  potato:
    '<path d="M16 54C12 34 32 20 54 22C78 24 90 40 86 58C82 78 62 86 42 82C26 79 18 68 16 54Z" fill="#c8995f"/><path d="M24 46C28 36 38 30 50 30" stroke="#ddb77f" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#8d6331"><ellipse cx="36" cy="52" rx="3" ry="2"/><ellipse cx="58" cy="40" rx="3" ry="2"/><ellipse cx="66" cy="62" rx="3" ry="2"/><ellipse cx="46" cy="70" rx="3" ry="2"/></g>',
  pepper:
    '<path d="M50 30C36 24 18 30 18 52C18 74 30 90 42 88C46 87 48 84 50 84C52 84 54 87 58 88C70 90 82 74 82 52C82 30 64 24 50 30Z" fill="#43a047"/><path d="M50 32C46 50 46 70 50 84" stroke="#2e7d32" stroke-width="3" fill="none"/><path d="M28 44C30 38 36 34 42 34" stroke="#7bd389" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M50 32C50 22 54 14 62 12" stroke="#2e7d32" stroke-width="6" fill="none" stroke-linecap="round"/>',
  shirt:
    '<path d="M36 12L20 18L4 36L18 48L26 40V90H74V40L82 48L96 36L80 18L64 12C62 20 56 24 50 24C44 24 38 20 36 12Z" fill="#4cc9f0" stroke="#2a9fc4" stroke-width="3" stroke-linejoin="round"/><path d="M36 12C38 20 44 24 50 24C56 24 62 20 64 12" fill="none" stroke="#2a9fc4" stroke-width="3"/>',
  pants:
    '<path d="M26 8H74L82 92H58L50 38L42 92H18Z" fill="#3a5ba0" stroke="#2a4378" stroke-width="3" stroke-linejoin="round"/><path d="M26 18H74" stroke="#2a4378" stroke-width="3"/><path d="M34 26q4 6 10 6M66 26q-4 6-10 6" stroke="#6f8fd0" stroke-width="2.5" fill="none"/><circle cx="50" cy="13" r="2.5" fill="#cfd6e4"/>',
  jacket:
    '<path d="M36 10L18 18L8 70L20 74L26 50V92H74V50L80 74L92 70L82 18L64 10L50 26Z" fill="#e63946" stroke="#b5212e" stroke-width="3" stroke-linejoin="round"/><path d="M50 26V92" stroke="#cfd6e4" stroke-width="4"/><path d="M36 10L44 34L50 26L56 34L64 10" fill="#b5212e"/><rect x="30" y="62" width="12" height="4" rx="2" fill="#b5212e"/><rect x="58" y="62" width="12" height="4" rx="2" fill="#b5212e"/>',
  bus: '<rect x="6" y="22" width="88" height="54" rx="10" fill="#ffc928" stroke="#d9a400" stroke-width="3"/><g fill="#bfe6ff" stroke="#d9a400" stroke-width="2"><rect x="14" y="30" width="16" height="16" rx="3"/><rect x="34" y="30" width="16" height="16" rx="3"/><rect x="54" y="30" width="16" height="16" rx="3"/><rect x="74" y="30" width="14" height="22" rx="3"/></g><path d="M6 56H94" stroke="#1d2230" stroke-width="4"/><g fill="#1d2230"><circle cx="26" cy="78" r="10"/><circle cx="74" cy="78" r="10"/></g><g fill="#cfd6e4"><circle cx="26" cy="78" r="4"/><circle cx="74" cy="78" r="4"/></g><rect x="88" y="60" width="6" height="6" rx="2" fill="#ff7043"/>',
  // things to count: bold, simple outlines that still read when they are small
  apple:
    '<path d="M50 30C40 20 14 22 12 50C10 74 28 94 42 92C47 91 48 89 50 89C52 89 53 91 58 92C72 94 90 74 88 50C86 22 60 20 50 30Z" fill="#e63946" stroke="#b3202c" stroke-width="3"/><path d="M50 31C49 22 51 14 56 8" stroke="#7a4a2a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M56 20C62 8 76 6 84 10C80 22 68 27 56 20Z" fill="#4caf50" stroke="#2e7d32" stroke-width="2.5"/><path d="M24 46C26 38 31 34 37 33" stroke="#ff9aa2" stroke-width="7" fill="none" stroke-linecap="round"/>',
  cookie:
    '<circle cx="50" cy="51" r="42" fill="#d99a4e" stroke="#a86a2a" stroke-width="3.5"/><path d="M20 40C25 26 37 18 50 17" stroke="#edbd7e" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#5a3218"><ellipse cx="38" cy="36" rx="7" ry="6"/><ellipse cx="65" cy="33" rx="6" ry="7"/><ellipse cx="28" cy="58" rx="6" ry="6"/><ellipse cx="53" cy="55" rx="7" ry="6"/><ellipse cx="74" cy="59" rx="6" ry="6"/><ellipse cx="42" cy="77" rx="6" ry="5"/><ellipse cx="62" cy="77" rx="5" ry="5"/></g>',
  duck: '<path d="M8 56C20 62 26 60 36 54C34 46 32 42 32 34C32 20 43 10 56 10C70 10 80 20 80 33C80 41 77 47 72 52C82 57 90 64 88 74C86 88 70 92 50 92C26 92 8 80 8 56Z" fill="#ffd23f" stroke="#d9a400" stroke-width="3" stroke-linejoin="round"/><path d="M78 28C86 27 94 29 97 33C94 39 85 41 78 39Z" fill="#ff8c2a" stroke="#d96c0f" stroke-width="2.5" stroke-linejoin="round"/><circle cx="62" cy="27" r="5" fill="#1d2230"/><circle cx="63.5" cy="25.5" r="1.7" fill="#fff"/><path d="M34 68C42 80 60 80 68 66C58 62 46 62 34 68Z" fill="#f2b90c"/>',
  fish: '<path d="M70 50L95 27C90 42 90 58 95 73Z" fill="#ff7a1a" stroke="#cf5a05" stroke-width="3" stroke-linejoin="round"/><path d="M40 26C46 12 60 12 66 18C64 24 62 28 58 32Z" fill="#ff7a1a" stroke="#cf5a05" stroke-width="3" stroke-linejoin="round"/><path d="M5 52C14 32 32 22 48 24C62 26 72 38 78 50C72 64 62 76 48 78C32 80 14 70 5 52Z" fill="#ff9a3c" stroke="#cf5a05" stroke-width="3"/><path d="M36 28C44 42 44 60 36 76" stroke="#fff" stroke-width="7" fill="none"/><path d="M56 30C62 44 62 58 56 72" stroke="#fff" stroke-width="6" fill="none"/><circle cx="22" cy="46" r="6" fill="#fff"/><circle cx="21" cy="46" r="3.6" fill="#1d2230"/>',
  ball: '<circle cx="50" cy="50" r="43" fill="#fff"/><path d="M50 50C46 32 50 16 62 9A43 43 0 0 0 27 14C27 30 36 44 50 50Z" fill="#e63946"/><path d="M50 50C68 46 84 50 92 60A43 43 0 0 0 82 22C68 24 56 34 50 50Z" fill="#ffd23f"/><path d="M50 50C54 68 48 84 38 91A43 43 0 0 0 74 86C76 70 66 56 50 50Z" fill="#2f7fe0"/><path d="M50 50C32 54 16 50 8 40A43 43 0 0 0 17 77C32 76 45 66 50 50Z" fill="#3fae5a"/><circle cx="50" cy="50" r="6" fill="#fff"/><circle cx="50" cy="50" r="43" fill="none" stroke="#2b3a55" stroke-width="3.5"/>',
  flower:
    '<g fill="#ff7ab8" stroke="#d64a90" stroke-width="3"><circle cx="50" cy="22" r="18"/><circle cx="77" cy="41" r="18"/><circle cx="67" cy="73" r="18"/><circle cx="33" cy="73" r="18"/><circle cx="23" cy="41" r="18"/></g><circle cx="50" cy="50" r="20" fill="#ff7ab8"/><circle cx="50" cy="50" r="15" fill="#ffd23f" stroke="#d9a400" stroke-width="3"/>',
};
