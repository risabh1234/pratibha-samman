/* Bhaktivedanta Awards · built-in assistant brain (no API key needed).
   Scores every question against ~90 intents (weighted keywords in English, Hinglish, Hindi and a little Odia,
   prefix + one-typo matching), detects professions, cities, ages and reference / certificate IDs, remembers the
   previous topic for follow-ups ("how much?"), varies its wording, and suggests next questions.
   API: BVA_KB.reply(question) → {a, wa, chips, intent, score}. Loaded lazily when the chat opens. */
(function () {
  'use strict';
  const SITE = 'https://bhaktivedantaawards.com/';
  const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const norm = q => ' ' + strip(String(q).toLowerCase()).replace(/[’'`]/g, '').replace(/\bhonor/g, 'honour').replace(/\bfavor/g, 'favour').replace(/[^a-z0-9ऀ-ॿ଀-୿]+/g, ' ').trim() + ' ';
  const pick = (arr, key) => { if (!arr || !arr.length) return ''; const last = pick.m[key]; let i = Math.floor(Math.random() * arr.length); if (arr.length > 1 && i === last) i = (i + 1) % arr.length; pick.m[key] = i; return arr[i]; };
  pick.m = {};
  const isHindi = q => /[ऀ-ॿ]/.test(q) || /\b(kya|kaise|kitna|kitne|kitni|hai|hain|mujhe|mera|meri|kaun|kab|kahan|chahiye|karna|karu|karein|batao|bataiye|aap|ap|kripya|paisa|paise|nahi|nahin|haan|accha|acha|theek|thik|kyu|kyon|wala|wali)\b/i.test(q);
  const isOdia = q => /[଀-୿]/.test(q) || /\b(kana|kemiti|kete|mote|mora|achhi|heba|karibi|dhanyabad)\b/i.test(q);

  /* ---------- one-typo tolerant word match ---------- */
  function lev1(a, b) {               // true if edit distance ≤ 1
    if (a === b) return true; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    let i = 0, j = 0, e = 0;
    while (i < la && j < lb) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false;
      if (la === lb && a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; continue; }   // swapped letters (fess → fees)
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; } }
    return e + (la - i) + (lb - j) <= 1;
  }
  // returns the word (or phrase) of the question that matched the term, or null
  function has(qn, words, term, exact) {
    if (exact) return qn.includes(' ' + term + ' ') ? term : null;        // whole words only ("have" must never match "hate")
    if (term.includes(' ')) return qn.includes(' ' + term) ? term : null; // phrase: prefix of a word run
    if (term.length <= 3) return qn.includes(' ' + term + ' ') ? term : null;   // short words must match exactly ("hi" ≠ "hindi")
    for (const w of words) if (w.startsWith(term)) return w;              // word prefix (fee → fees, nominat → nomination)
    if (term.length >= 4) for (const w of words) if (w.length >= 4 && (lev1(w, term) || term.length >= 5 && lev1(w.slice(0, term.length), term))) return w;   // one typo
    return null;
  }

  /* ---------- facts used in answers ---------- */
  const P = {
    e: 'E-Certificate, ₹499: a verifiable e-certificate and an authorised e-letter, ready the moment payment is confirmed',
    h: 'Hardbound, ₹1,999: a laminated certificate, a medal, and your authorised award letter rolled as a scroll and tied with a ribbon, couriered to you',
    t: 'Trophy, ₹3,499: everything in Hardbound, plus the Lotus Arch trophy with your name plate',
    g: 'Signature, ₹4,999: everything in Trophy, with a framed certificate in place of the laminated one, your own Feature Film and a token gift from us',
    s: 'Sammān Samāroh, ₹9,999: everything in Signature, plus being honoured on stage in the city of your choice, a 2-minute address, event photographs and a family lunch',
    f: 'The Feature Film is a 2–3 minute film on your life and work, written by our team from your story, ready in 5–7 days and also featured on our platforms. It is included in Signature (₹4,999) and Sammān Samāroh (₹9,999), or you can add it to E-Certificate, Hardbound or Trophy for ₹1,499',
  };
  const FEE = 'Where your fee goes: it covers making and delivering your honour and paying the staff who prepare it. The rest goes to charity.';
  const ALLP = `• ${P.e}\n• ${P.h}\n• ${P.t}\n• ${P.g}\n• ${P.s}\nEvery package includes a written feature with photos of your work on our website and Instagram, free. A Feature Film can be added for ₹1,499.`;
  const HON = {
    seva: ['Bhaktivedanta Sevā Ratna Puraskār', 'for social workers, volunteers, NGO leaders and those who feed, heal and serve'],
    vidya: ['Bhaktivedanta Vidyā Gaurav Sammān', 'for teachers, professors, scholars and writers who spread knowledge and values'],
    yuva: ['Bhaktivedanta Yuva Pratibhā Puraskār', 'for young achievers under 30'],
    gaurav: ['Bhaktivedanta Utkarṣa Puraskār', 'for excellence in a profession, enterprise, art or culture, built with integrity'],
    prerana: ['Bhaktivedanta Preraṇā Puraskār', 'for those who inspire others: mentors, value educators and women leading change'],
    vibhuti: ['Bhaktivedanta Vibhūti Sammān', 'for a lifetime of contribution'],
  };
  const hon = k => `${HON[k][0]}, ${HON[k][1]}`;
  const NOM = `Tap "Nominate now" or open ${SITE}#nominate`;

  /* ---------- intents: k = [term, weight] ; a = English variants ; hi = Hindi ; or = Odia ; c = follow-up chips ---------- */
  const I = [
    // —— conversation ——
    { id: 'kw', exact: 1, max: 1, k: [['honour', 9], ['honor', 9], ['link', 6], ['award', 5], ['awards', 5]],   // the word from our Instagram posts (Comment HONOUR → DM → WhatsApp)
      a: ['Namaste 🙏 Welcome to the Bhaktivedanta Awards, and thank you for coming from Instagram! Nominating is free and takes about 2 minutes. You can nominate yourself or someone you admire: https://bhaktivedantaawards.com/#nominate\nA real person reads every story. If it is selected, we message you here, and you pay only then, from ₹499. Is this for yourself, or for someone you admire?'], hi: ['नमस्ते 🙏 Bhaktivedanta Awards में आपका स्वागत है! नामांकन मुफ़्त है और लगभग 2 मिनट लगते हैं। आप ख़ुद को या किसी प्रेरक व्यक्ति को नामांकित कर सकते हैं: https://bhaktivedantaawards.com/#nominate\nहर कहानी एक व्यक्ति पढ़ता है। चयन होने पर ही हम आपको यहाँ संदेश भेजते हैं और तभी भुगतान होता है, ₹499 से।'], chips: ['It is for myself', 'For someone I admire', 'How much does it cost?'] },
    { id: 'insta', k: [['instagram', 6], ['insta', 5], ['saw your post', 8], ['your post', 6], ['your reel', 7], ['saw your reel', 8], ['saw your ad', 8], ['your ad', 5], ['facebook', 4]],
      a: ['Namaste 🙏 Welcome to the Bhaktivedanta Awards, and thank you for coming from Instagram! Nominating is free and takes about 2 minutes. You can nominate yourself or someone you admire: https://bhaktivedantaawards.com/#nominate\nA real person reads every story. If it is selected, we message you here, and you pay only then, from ₹499. Is this for yourself, or for someone you admire?'], hi: ['नमस्ते 🙏 Bhaktivedanta Awards में आपका स्वागत है! नामांकन मुफ़्त है और लगभग 2 मिनट लगते हैं। आप ख़ुद को या किसी प्रेरक व्यक्ति को नामांकित कर सकते हैं: https://bhaktivedantaawards.com/#nominate\nहर कहानी एक व्यक्ति पढ़ता है। चयन होने पर ही हम आपको यहाँ संदेश भेजते हैं और तभी भुगतान होता है, ₹499 से।'], chips: ['It is for myself', 'For someone I admire', 'How much does it cost?'] },
    { id: 'greet', k: [['hi', 2], ['hii', 2], ['hello', 2], ['hey', 2], ['namaste', 3], ['namaskar', 3], ['hare krishna', 3], ['radhe', 2], ['jai', 1], ['good morning', 3], ['good evening', 3], ['good afternoon', 3], ['pranam', 3], ['नमस्ते', 3], ['ନମସ୍କାର', 3]], max: 3,
      a: ['Namaste 🙏 How can I help you today? I can explain the six honours, help you choose a package, or guide you through a free nomination.', 'Namaste 🙏 Welcome to the Bhaktivedanta Awards. Is this for yourself, or for someone you admire?', 'Namaste 🙏 Happy to help. Would you like to know how nominating works, or which honour fits someone?'],
      hi: ['नमस्ते 🙏 मैं आपकी कैसे मदद कर सकता हूँ? मैं छह सम्मान, पैकेज, या मुफ़्त नामांकन के बारे में बता सकता हूँ।', 'नमस्ते 🙏 भक्तिवेदान्त अवॉर्ड्स में आपका स्वागत है। क्या यह आपके लिए है या किसी और के लिए जिन्हें आप सम्मानित करना चाहते हैं?'],
      or: ['ନମସ୍କାର 🙏 ଆପଣଙ୍କୁ କିପରି ସାହାଯ୍ୟ କରିପାରିବି? ନାମାଙ୍କନ ମାଗଣା, ଚୟନ ହେଲେ ହିଁ ଦେୟ।'],
      c: ['How does it work?', 'Is nominating free?', 'Which honour fits a teacher?'] },
    { id: 'howareyou', k: [['how are you', 4], ['how r u', 4], ['kaise ho', 4], ['kaise hain', 4], ['whats up', 3], ['sup', 1], ['kemiti achha', 4]],
      a: ['I\'m well, thank you for asking 🙏 How can I help you today?', 'Doing well and happy to help! Are you thinking of nominating someone?'], hi: ['मैं ठीक हूँ, पूछने के लिए धन्यवाद 🙏 बताइए, मैं कैसे मदद करूँ?'] },
    { id: 'whoareyou', k: [['who are you', 4], ['your name', 3], ['what are you', 3], ['are you a bot', 4], ['are you human', 4], ['are you real', 4], ['are you ai', 4], ['robot', 3], ['chatbot', 3], ['tum kaun', 4], ['aap kaun', 4], ['kaun ho', 3]],
      a: ['I\'m the Awards Assistant, a helper on this website. I can answer questions about the honours, packages and nominating. For anything personal, a real person from our team is one tap away on WhatsApp.'],
      hi: ['मैं अवॉर्ड्स असिस्टेंट हूँ, इस वेबसाइट का सहायक। सम्मान, पैकेज और नामांकन से जुड़े सवालों में मदद करता हूँ। किसी व्यक्ति से बात करनी हो तो WhatsApp पर हमारी टीम है।'], c: ['Talk to a person', 'How does it work?'] },
    { id: 'thanks', k: [['thank', 4], ['thanks', 4], ['thx', 3], ['ty', 2], ['dhanyavad', 4], ['dhanyabad', 4], ['shukriya', 4], ['great', 1], ['awesome', 2], ['nice', 1], ['helpful', 2], ['धन्यवाद', 4], ['ଧନ୍ୟବାଦ', 4]], max: 4,
      a: ['You\'re most welcome 🙏 If someone inspiring comes to mind, nominating them is free and takes 3 minutes.', 'Happy to help 🙏 Anything else you\'d like to know?', 'My pleasure 🙏 Wishing you all the best.'],
      hi: ['आपका स्वागत है 🙏 कोई प्रेरक व्यक्ति याद आए तो उन्हें मुफ़्त में नामांकित करें, सिर्फ़ 3 मिनट लगते हैं।'] },
    { id: 'bye', k: [['bye', 4], ['goodbye', 4], ['see you', 3], ['good night', 3], ['tata', 3], ['alvida', 4]], max: 4,
      a: ['Goodbye 🙏 Come back any time. Nominations are open for 2027.', 'Take care 🙏 Hare Krishna, and thank you for visiting.'] },
    { id: 'ack', k: [['ok', 2], ['okay', 2], ['k', 1], ['hmm', 2], ['fine', 1], ['cool', 2], ['got it', 3], ['acha', 2], ['accha', 2], ['theek', 2], ['thik', 2], ['alright', 2], ['sure', 1]], max: 3,
      a: ['Great 🙏 Would you like to start a free nomination, or ask anything else?', 'Wonderful. Anything else I can help with?'], hi: ['बहुत अच्छा 🙏 क्या आप मुफ़्त नामांकन शुरू करना चाहेंगे?'], c: ['Start a nomination', 'What do the packages include?'] },
    { id: 'yes', k: [['yes', 3], ['yeah', 3], ['yep', 3], ['haan', 3], ['ha ji', 3], ['han', 2], ['sure', 2], ['please', 1]], max: 3,
      a: [`Wonderful! ${NOM}. It's free, takes about 3 minutes, and you get a reference ID straight away.`], hi: ['बहुत अच्छा! ऊपर "Nominate now" दबाइए। यह मुफ़्त है, 3 मिनट लगते हैं और आपको तुरंत रेफ़रेंस ID मिल जाती है।'] },
    { id: 'no', k: [['no', 2], ['nope', 3], ['nahi', 3], ['nahin', 3], ['not now', 3], ['later', 2]], max: 3,
      a: ['No problem at all 🙏 I\'m here whenever you need me.'], hi: ['कोई बात नहीं 🙏 जब भी ज़रूरत हो, मैं यहीं हूँ।'] },
    { id: 'abuse', exact: 1, k: [['stupid', 3], ['idiot', 3], ['useless', 3], ['fool', 3], ['shut up', 4], ['bakwas', 3], ['pagal', 3], ['bewakoof', 3], ['fuck', 4], ['fucking', 4], ['shit', 3], ['shitty', 3], ['damn', 2], ['hate you', 3], ['worst', 2], ['bad bot', 4], ['dumb', 3]],
      a: ['I\'m sorry if I got something wrong 🙏 Tell me what you\'re looking for, or tap below to talk to a person on our team.', 'I may not have understood you well. Our team will happily help on WhatsApp 🙏'], wa: true },
    { id: 'joke', k: [['joke', 4], ['funny', 3], ['make me laugh', 4], ['bored', 3], ['entertain', 3], ['chutkula', 4], ['mazak', 3], ],
      a: ['Here\'s one: what award does a humble teacher deserve? The one they\'d never nominate themselves for. That\'s why nominating someone else is our favourite 😊', 'I\'m better at honours than humour 😊 But I can help you surprise someone you admire with an honour they\'ll never forget.', 'I\'ll leave the jokes to the comedians 😊 Shall I tell you about the six honours instead?'], c: ['Tell me about the six honours'] },
    { id: 'flirt', k: [['love you', 5], ['i love', 4], ['marry', 5], ['girlfriend', 5], ['boyfriend', 5], ['date me', 5], ['cute', 4], ['beautiful', 3], ['pyar', 5], ['i like you', 5]],
      a: ['That\'s very kind of you 😊 I\'m just the Awards Assistant, but I\'d love to help you honour someone you truly admire.', 'Aww, thank you 😊 Save that love for someone who deserves an honour. Shall I help you nominate them?'], c: ['Start a nomination'] },
    { id: 'test', k: [['test', 3], ['testing', 3], ['asdf', 4], ['hello world', 3], ['check', 1]], max: 3,
      a: ['Loud and clear 🙏 Ask me anything about the Bhaktivedanta Awards.'] },
    { id: 'offtopic', k: [['weather', 3], ['cricket', 3], ['ipl', 3], ['movie', 2], ['politics', 3], ['election', 3], ['modi', 3], ['bitcoin', 3], ['stock', 2], ['recipe', 3], ['homework', 3], ['code', 2], ['python', 3], ['news', 2], ['song', 2], ['game', 2], ['football', 3]],
      a: ['That\'s outside what I know, I\'m afraid 😊 I\'m here for the Bhaktivedanta Awards: honours, nominations and packages. What would you like to know?', 'I\'ll have to pass on that one 😊 But if you know someone whose work deserves recognition, I can help you honour them.'], c: ['How does it work?', 'Is nominating free?'] },

    // —— about ——
    { id: 'about', k: [['what is', 1], ['what is this', 5], ['whats this', 5], ['what is it', 3], ['what do you do', 4], ['what is this platform', 6], ['what is this website', 6], ['platform', 2], ['about', 2], ['bhaktivedanta award', 4], ['this award', 3], ['these award', 3], ['what are the award', 4], ['tell me', 1], ['explain', 2], ['purpose', 3], ['mission', 3], ['vision', 3], ['kya hai', 3], ['kya h', 2], ['ke bare', 3], ['बारे', 3]], topic: 'about',
      a: ['We are a platform where you can showcase your work and service, and become part of a growing network of like-minded people. Our awards recognise lives of talent and service, in the spirit of Śrīla Prabhupāda. There are six categories of honours, nominating is free, and every certificate can be verified online.', 'The Bhaktivedanta Awards are a platform to showcase your work and service, and to join a network of like-minded people: teachers, sevaks, social workers, doctors, artists, founders and young achievers. Our awards recognise lives of talent and service, inspired by Śrīla Prabhupāda. Nominating is free, and every certificate can be verified online.'],
      hi: ['भक्तिवेदान्त अवॉर्ड्स एक मंच है जहाँ आप अपने काम और सेवा को सबके सामने रख सकते हैं, और समान विचारों वाले लोगों के एक बढ़ते नेटवर्क का हिस्सा बन सकते हैं। हमारे सम्मान श्रील प्रभुपाद की प्रेरणा से प्रतिभा और सेवा से भरे जीवन को पहचानते हैं। सम्मान की छह श्रेणियाँ हैं, नामांकन मुफ़्त है, और हर प्रमाणपत्र ऑनलाइन सत्यापित किया जा सकता है।'],
      c: ['How does it work?', 'Tell me about the six honours', 'What do the packages include?'] },
    { id: 'iskcon', k: [['iskcon', 9], ['hare krishna', 7], ['hare krsna', 7], ['govindas', 7], ['govinda', 5], ['iit centre', 6], ['iit center', 6]],
      a: ['The Bhaktivedanta Awards began as an initiative at ISKCON IIT Center & Govinda\'s, Bhubaneswar, near IIT Bhubaneswar (Khudupur, Odisha 752050). It is run by ISKCON devotees as a separate programme, not by ISKCON as an organisation. The honours are open to people of every faith and background: what matters is a life of talent offered in service to others.'], c: ['How does it work?', 'Tell me about the six honours'] },
    { id: 'who', k: [['who runs', 4], ['who started', 4], ['founder', 4], ['owner', 3], ['organis', 3], ['organiz', 3], ['behind this', 4], ['team', 2], ['company', 2], ['trust', 1], ['ngo behind', 4], ['kisne', 3], ['kaun chala', 4]],
      a: ['The Bhaktivedanta Awards began as an initiative at ISKCON IIT Center & Govinda\'s, Bhubaneswar (near IIT Bhubaneswar, Khudupur, Odisha 752050), and are run by ISKCON devotees as a separate programme, through a small team inspired by Śrīla Prabhupāda\'s life of service. A real person on our team reads every nomination. You can reach us on WhatsApp or at hello@bhaktivedantaawards.com.'], c: ['Talk to a person', 'Is it genuine?'] },
    { id: 'where', k: [['where are you', 4], ['based', 3], ['location', 3], ['address', 2], ['office', 3], ['kahan', 3], ['bhubaneswar', 2], ['odisha', 1], ['visit you', 4]],
      a: ['We are based in Bhubaneswar, Odisha, and work online, so honorees from anywhere in India (and abroad) can be nominated. Physical honours are couriered, and the Sammān Samāroh is held in the city of the honoree\'s choice.'] },
    { id: 'legit', k: [['genuine', 4], ['legit', 4], ['real or fake', 5], ['fake', 4], ['scam', 5], ['fraud', 5], ['trust', 3], ['trustworthy', 4], ['safe', 2], ['cheat', 4], ['believe', 2], ['proof', 2], ['asli', 3], ['nakli', 4], ['dhokha', 5], ['farzi', 4]],
      a: ['A fair question, and we\'re glad you asked. Three things keep us honest: nominating is free and you pay only after you are selected; we never claim government recognition; and every certificate carries a unique ID and QR code that opens the honoree\'s official page on this website, so anyone can verify it.'],
      hi: ['अच्छा सवाल है। हम ईमानदार हैं: नामांकन मुफ़्त है और चयन के बाद ही भुगतान होता है; हम कोई सरकारी मान्यता का दावा नहीं करते; और हर प्रमाणपत्र पर यूनिक ID और QR कोड है जिससे कोई भी इसे वेबसाइट पर जाँच सकता है।'], c: ['How do I verify a certificate?', 'Is it a government award?'] },
    { id: 'govt', k: [['government', 4], ['govt', 4], ['official', 2], ['recogni', 3], ['ministry', 4], ['niti aayog', 5], ['national award', 4], ['padma', 4], ['sarkari', 4], ['सरकारी', 4], ['registered', 2], ['certified', 2], ['iso', 3], ['accredit', 4], ['value of certificate', 4]],
      a: ['No, and we say so proudly: the Bhaktivedanta Awards began as an initiative at ISKCON IIT Center & Govinda\'s, Bhubaneswar, and are not a government award, with no government recognition or endorsement. Their value is in being honest and verifiable: every certificate can be checked on this website.'],
      hi: ['नहीं, और हम यह गर्व से कहते हैं: यह एक स्वतंत्र सम्मान कार्यक्रम है, कोई सरकारी पुरस्कार नहीं। इसकी ताक़त ईमानदारी और वेरिफ़िकेशन में है: हर प्रमाणपत्र वेबसाइट पर जाँचा जा सकता है।'] },
    { id: 'prabhupada', k: [['prabhupada', 4], ['prabhupad', 4], ['bhaktivedanta swami', 5], ['who is bhaktivedanta', 5], ['why bhaktivedanta', 5], ['name meaning', 3], ['why this name', 4], ['प्रभुपाद', 4]],
      a: ['Śrīla Prabhupāda (A.C. Bhaktivedanta Swami) set out for America in 1965 at the age of sixty-nine, with a trunk of books and unshakeable faith, and gave his whole talent to serving others. These awards carry his name to honour that same spirit: talent offered in service.'] },
    { id: 'religion', k: [['religion', 4], ['hindu only', 5], ['muslim', 3], ['christian', 3], ['sikh', 3], ['other faith', 4], ['any religion', 5], ['caste', 4], ['devotee only', 5], ['non devotee', 5], ['iskcon', 3], ['religious', 3], ['dharm', 2]],
      a: ['The honours are open to everyone, of any faith or background. What matters is a life of talent offered in service to others. The awards began as an initiative at ISKCON IIT Center & Govinda\'s, Bhubaneswar, inspired by Śrīla Prabhupāda\'s example, and they are open to all.'] },

    // —— process ——
    { id: 'how', k: [['how does it work', 6], ['how it works', 6], ['process', 4], ['procedure', 4], ['steps', 3], ['kaise kaam', 5], ['kaise hota', 4], ['prakriya', 4], ['what happens', 3], ['how to apply', 5], ['apply', 3], ['register', 3], ['registration', 3], ['join', 2], ['participate', 3]], topic: 'process',
      a: ['It\'s simple:\n1. Nominate yourself or someone you admire: a free 3-minute form, and you get a reference ID instantly.\n2. A real person reads the story within 24 hours and selects on merit.\n3. If selected, you receive a WhatsApp message with a secure payment link for the package you chose.\n4. Once paid, the e-certificate is ready to download and the honoree\'s official page goes live. Physical honours are couriered.'],
      hi: ['बहुत आसान है:\n1. ख़ुद को या किसी और को नामांकित करें: 3 मिनट का मुफ़्त फ़ॉर्म, तुरंत रेफ़रेंस ID।\n2. 24 घंटे में हमारी टीम कहानी पढ़कर योग्यता पर चयन करती है।\n3. चयन होने पर WhatsApp पर भुगतान लिंक आता है।\n4. भुगतान के बाद ई-प्रमाणपत्र डाउनलोड के लिए तैयार और आपका आधिकारिक पेज लाइव।'],
      or: ['୧. ମାଗଣା ନାମାଙ୍କନ (୩ ମିନିଟ) ୨. ୨୪ ଘଣ୍ଟାରେ ସମୀକ୍ଷା ୩. ଚୟନ ହେଲେ WhatsAppରେ ପେମେଣ୍ଟ ଲିଙ୍କ ୪. ପେମେଣ୍ଟ ପରେ ଇ-ସାର୍ଟିଫିକେଟ୍ ତୁରନ୍ତ।'],
      c: ['Is nominating free?', 'What do the packages include?', 'Start a nomination'] },
    { id: 'nominate', k: [['nominat', 5], ['nomination', 5], ['form', 3], ['apply', 3], ['submit', 3], ['start', 2], ['naamankan', 5], ['nominate kaise', 6], ['नामांकन', 5], ['ନାମାଙ୍କନ', 5]], topic: 'nominate',
      a: [`${NOM}. It takes about 3 minutes: tell us who they are, their work and their story. Nothing to pay. You get a reference ID instantly, and our team replies on WhatsApp within 24 hours.`, `Happy to help you nominate! ${NOM}. It's free, and you can nominate yourself or someone you admire.`],
      hi: ['ऊपर "Nominate now" दबाइए या bhaktivedantaawards.com/#nominate खोलिए। 3 मिनट का मुफ़्त फ़ॉर्म है; तुरंत रेफ़रेंस ID मिलती है और 24 घंटे में WhatsApp पर जवाब आता है।'],
      or: ['ଉପରେ "Nominate now" ଦବାନ୍ତୁ। ୩ ମିନିଟ, ସମ୍ପୂର୍ଣ୍ଣ ମାଗଣା।'], c: ['What should I write in the story?', 'Which honour fits?', 'How long does review take?'] },
    { id: 'self', k: [['myself', 4], ['my self', 4], ['nominate me', 4], ['for me', 2], ['apne aap', 4], ['khud', 4], ['self nominat', 5], ['can i nominate myself', 6]],
      a: [`Yes, you can nominate yourself. Many deserving people never get nominated, so self-nominations are welcome. ${NOM} and choose "Myself".`], hi: ['हाँ, आप ख़ुद को भी नामांकित कर सकते हैं। फ़ॉर्म में "Myself" चुनिए।'] },
    { id: 'other', k: [['someone else', 5], ['my father', 4], ['my mother', 4], ['my teacher', 4], ['my friend', 4], ['my boss', 4], ['my wife', 4], ['my husband', 4], ['my guru', 4], ['parents', 3], ['grandfather', 3], ['grandmother', 3], ['nominate my', 5], ['nominate a', 3], ['surprise', 3], ['gift', 3], ['papa', 3], ['mummy', 3], ['maa', 2]],
      a: [`That's our favourite kind of nomination 🙏 ${NOM}, choose "Someone else", and add your own name and WhatsApp so we can keep you updated. If they are selected, you can keep it a surprise and pay on their behalf.`, 'Honouring someone you admire is a beautiful gesture. Fill the free form as "Someone else"; we will review their story within 24 hours and update you on WhatsApp.'],
      hi: ['यह हमारा सबसे प्रिय नामांकन है 🙏 फ़ॉर्म में "Someone else" चुनें और अपना नाम व WhatsApp जोड़ें। चाहें तो सरप्राइज़ रखें और उनकी ओर से भुगतान करें।'], c: ['Which honour fits?', 'What do the packages include?'] },
    { id: 'bulk', k: [['school', 2], ['college', 2], ['institution', 4], ['company', 2], ['organisation', 2], ['many people', 4], ['multiple', 3], ['group', 3], ['bulk', 4], ['staff', 3], ['employees', 4], ['teachers day', 4], ['all teachers', 5], ['hospital', 2], ['corporate', 4]],
      a: ['Yes, institutions can honour several people at once, for example a school on Teachers\' Day or a hospital on Doctors\' Day. Each person needs their own nomination (it\'s free), and for 5 or more honorees our team can arrange a group plan. Message us on WhatsApp and we\'ll help.'], wa: true },
    { id: 'multiple_nom', k: [['more than one', 4], ['how many nomination', 5], ['nominate many', 5], ['nominate two', 4], ['several', 3], ['again', 2]],
      a: ['You can nominate as many people as you like: just fill the form once for each person. Each nomination is reviewed on its own merit.'] },
    { id: 'story', k: [['what to write', 5], ['what should i write', 6], ['story', 3], ['description', 3], ['achievement', 3], ['details', 2], ['documents', 4], ['document', 4], ['proof', 3], ['certificate copy', 4], ['photo', 2], ['picture', 2], ['resume', 3], ['cv', 3], ['kya likhe', 5], ['kya likhu', 5]],
      a: ['Write from the heart, in a few honest lines: what they do, for how long, whom it helps, and one moment that shows who they are. Numbers help (students taught, people served, years). Links to articles or social media are welcome. No documents are needed to nominate.'],
      hi: ['दिल से, कुछ सच्ची पंक्तियाँ लिखें: वे क्या करते हैं, कितने समय से, किसकी मदद होती है, और एक ऐसा पल जो उनकी पहचान दिखाए। संख्याएँ मदद करती हैं। नामांकन के लिए कोई दस्तावेज़ ज़रूरी नहीं।'] },
    { id: 'eligible', k: [['eligib', 5], ['who can', 4], ['criteria', 4], ['qualif', 4], ['requirement', 4], ['conditions', 3], ['kaun nominate', 5], ['kaun le sakta', 5], ['yogya', 4], ['योग्य', 4]], topic: 'eligible',
      a: ['Anyone whose work serves others can be nominated: teachers, sevaks, social workers, doctors and nurses, artists, founders, mentors, homemakers who serve their community, young achievers and elders with a lifetime of contribution. Honorees are selected on merit: the impact of their work, its integrity, and the spirit of service.'],
      hi: ['जिनका काम दूसरों की सेवा करता है, वे सब नामांकित हो सकते हैं: शिक्षक, सेवक, समाजसेवी, डॉक्टर, कलाकार, उद्यमी, युवा और जीवनभर योगदान देने वाले बुज़ुर्ग। चयन योग्यता पर होता है।'], c: ['Which honour fits?', 'Is there an age limit?'] },
    { id: 'age', k: [['age limit', 6], ['how old', 4], ['minimum age', 6], ['old people', 3], ['children', 3], ['kids', 3], ['student', 2], ['umar', 4], ['umra', 4], ['उम्र', 4]],
      a: ['There is no age limit for most honours. The Yuva Pratibhā Puraskār is specially for achievers under 30, and the Vibhūti Sammān honours a lifetime of contribution, so it often suits elders. Nominees under 18 can be nominated by a parent or teacher.'] },
    { id: 'abroad', k: [['outside india', 6], ['abroad', 6], ['nri', 6], ['usa', 6], ['uk', 5], ['dubai', 6], ['canada', 6], ['australia', 6], ['america', 6], ['singapore', 6], ['international', 3], ['foreign', 4], ['other country', 4], ['videsh', 4], ['overseas', 4]],
      a: ['Yes, people outside India can be nominated. E-certificates and films work worldwide. For a trophy or hardbound certificate abroad, message us on WhatsApp for a shipping quote; the Sammān Samāroh can also be arranged in a city of your choice.'], wa: true },
    { id: 'review', k: [['how long', 4], ['review', 3], ['when will i know', 5], ['result', 3], ['selected or not', 5], ['response time', 4], ['reply', 2], ['kab tak', 4], ['kitne din', 4], ['waiting', 3], ['still waiting', 5], ['no reply', 5], ['24 hours', 4]], topic: 'review',
      a: ['A real person reads every story within 24 hours. If the nominee is selected, we message on WhatsApp with a congratulations note and a secure payment link. If it\'s been longer, message us on WhatsApp with your reference ID and we\'ll check straight away.'],
      hi: ['हर नामांकन 24 घंटे में पढ़ा जाता है। चयन होने पर WhatsApp पर बधाई संदेश और भुगतान लिंक आता है। देर हो तो अपनी रेफ़रेंस ID के साथ WhatsApp करें।'] },
    { id: 'selection', k: [['how do you select', 6], ['selection', 4], ['who decides', 5], ['jury', 5], ['judge', 4], ['panel', 4], ['merit', 3], ['chayan', 4], ['चयन', 4], ['basis', 3], ['shortlist', 4]],
      a: ['Our review team reads every story personally and selects on merit: the real impact of the work, how long and how sincerely it has been done, and the spirit of service behind it. Payment never influences selection, which is why nobody pays before being selected.'] },
    { id: 'notselected', k: [['not selected', 6], ['not been selected', 9], ['wasnt selected', 9], ['rejected', 5], ['declined', 5], ['reject', 4], ['what if not', 5], ['chayan nahi', 5]],
      a: ['If a nomination is not selected this time, nothing has been paid, so there is nothing to refund. We let you know kindly on WhatsApp, and you are welcome to nominate again next year, perhaps with more detail about the work.'] },
    { id: 'deadline', k: [['deadline', 5], ['last date', 6], ['closing date', 6], ['till when', 4], ['when close', 4], ['antim tithi', 5], ['last day', 5], ['kab tak', 3], ['open till', 5]],
      a: ['Nominations for the 2027 honours are open now. Honours are given in monthly cohorts, so the sooner you nominate, the sooner the story is reviewed. Follow us on Instagram for each cohort\'s dates.'] },
    { id: 'status', k: [['status', 5], ['my nomination', 4], ['track', 3], ['reference', 3], ['ref id', 5], ['order', 3], ['my order', 5], ['check my', 4]],
      a: ['Your personal link (the one we send you, ending in ?pay=your-reference) always shows the latest status: under review, selected, paid, or your honour ready to download. You can also sign in on our website (top right) to see all your nominations, or send your reference ID to us on WhatsApp.'], wa: true },
    { id: 'edit', k: [['edit', 4], ['change', 3], ['correct', 3], ['mistake', 4], ['wrong', 3], ['spelling', 5], ['update my', 4], ['name change', 5], ['galti', 4], ['badalna', 4]],
      a: ['No problem. A mistake on our side (spelling, name, honour or details) is corrected free: the e-certificate and letter are reissued at once and physical items are remade free. A change you ask for after approving your details is free for the e-certificate and letter; for physical items already made, we tell you the cost first. Send us your reference ID and the correct spelling on WhatsApp.'], wa: true },
    { id: 'cancel', k: [['cancel', 5], ['withdraw', 5], ['delete my nomination', 9], ['withdraw my nomination', 9], ['not interested', 4], ['band karo', 4]],
      a: ['Of course. Before payment, just send us your reference ID on WhatsApp and we withdraw the nomination; there is nothing to pay. After payment, if you cancel within 24 hours, before we start preparing your physical honour or film, that part is refunded in full. Once personalised items are in preparation they can\'t be refunded, but we still deliver everything you paid for.'], wa: true },

    // —— money ——
    { id: 'free', k: [['free', 7], ['nominating free', 8], ['free to nominate', 8], ['nomination free', 8], ['is it free', 6], ['any fee', 5], ['nomination fee', 6], ['entry fee', 6], ['muft', 5], ['free hai', 6], ['मुफ़्त', 5], ['मुफ्त', 5], ['magana', 5], ['ମାଗଣା', 5], ['charge for nomination', 6]],
      a: ['Yes, nominating is completely free. You pay only if you are selected, and only for the package you choose, starting at ₹499. Nobody pays before selection, so there is nothing to refund.', 'Completely free to nominate 🙏 Only after selection do you choose a package, from ₹499 for the e-certificate.'],
      hi: ['हाँ, नामांकन बिल्कुल मुफ़्त है। चयन होने पर ही, अपने चुने पैकेज के लिए भुगतान करें, ₹499 से शुरू।'], or: ['ହଁ, ନାମାଙ୍କନ ସମ୍ପୂର୍ଣ୍ଣ ମାଗଣା। ଚୟନ ହେଲେ ହିଁ ପ୍ୟାକେଜ୍ ଅନୁଯାୟୀ ଦେୟ, ₹୪୯୯ ରୁ।'], c: ['What do the packages include?', 'How does it work?'] },
    { id: 'price', k: [['price', 5], ['cost', 5], ['fee', 4], ['fees', 4], ['charge', 4], ['how much', 5], ['rate', 3], ['amount', 4], ['package', 5], ['packages', 5], ['plan', 3], ['options', 2], ['kitna', 5], ['kitne', 5], ['kitni', 5], ['paisa', 4], ['paise', 4], ['shulk', 5], ['कितना', 5], ['शुल्क', 5], ['dam', 2], ['kete', 4], ['pricing', 5], ['rupees', 3], ['rs', 2], ['inr', 3]], topic: 'price',
      a: [`Nominating is free. If selected, you choose how your honour arrives:\n${ALLP}`],
      hi: ['नामांकन मुफ़्त है। चयन होने पर पैकेज चुनें:\n• ई-प्रमाणपत्र + ई-पत्र ₹499\n• हार्डबाउंड: लैमिनेटेड प्रमाणपत्र, मेडल, रिबन वाला सम्मान-पत्र ₹1,999\n• ट्रॉफ़ी: हार्डबाउंड + लोटस आर्च ट्रॉफ़ी ₹3,499\n• सिग्नेचर: ट्रॉफ़ी, फ़्रेम किया प्रमाणपत्र, आपकी फ़िल्म और हमारी ओर से एक उपहार ₹4,999\n• सम्मान समारोह: सब कुछ, आपके शहर में मंच पर सम्मान और परिवार के साथ भोजन ₹9,999\nहर पैकेज में वेबसाइट और Instagram पर आपका परिचय मुफ़्त।'],
      c: ['Which package do you recommend?', 'Where does my fee go?', 'What is the Samāroh?'] },
    { id: 'recommend', k: [['which package', 6], ['recommend', 5], ['suggest', 4], ['best package', 6], ['best option', 5], ['most popular', 5], ['should i choose', 5], ['konsa', 4], ['kaunsa', 4], ['compare', 4], ['difference', 4], ['worth', 3]],
      a: ['Most honorees choose the Trophy (₹3,499): the Lotus Arch trophy, a medal, a laminated certificate and a ribbon-tied award letter, delivered home. For the complete honour, Signature (₹4,999) adds a framed certificate, your own film and a gift from us. For a once-in-a-lifetime moment before family and community, choose the Sammān Samāroh (₹9,999). On a budget, the ₹499 e-certificate is fully verifiable.'],
      hi: ['ज़्यादातर लोग ट्रॉफ़ी (₹3,499) चुनते हैं: ट्रॉफ़ी, मेडल, लैमिनेटेड प्रमाणपत्र और रिबन वाला सम्मान-पत्र, घर तक। पूरा सम्मान चाहिए तो सिग्नेचर (₹4,999)। परिवार के सामने मंच पर सम्मान चाहिए तो सम्मान समारोह (₹9,999)। कम बजट में ₹499 का ई-प्रमाणपत्र भी पूरी तरह वेरिफ़ाई होता है।'] },
    { id: 'ecert', k: [['e certificate', 6], ['ecertificate', 6], ['e-certificate', 6], ['digital certificate', 6], ['online certificate', 5], ['pdf', 4], ['499', 5], ['cheapest', 4], ['basic', 3], ['download', 3]], topic: 'ecert',
      a: [`${P.e}. It works worldwide, carries a unique ID and QR code, and your official honoree page goes live at the same time.`] },
    { id: 'hardbound', k: [['hardbound', 6], ['hard copy', 6], ['hardcopy', 6], ['printed certificate', 6], ['physical certificate', 6], ['laminat', 6], ['scroll', 5], ['ribbon', 4], ['1999', 5], ['1,999', 5], ['letter', 2]], topic: 'hardbound',
      a: [`${P.h}, with the e-certificate included. It arrives by courier in 7–12 working days, and your personal link shows the tracking.`] },
    { id: 'signature', k: [['signature', 7], ['complete package', 6], ['framed', 6], ['frame', 4], ['4999', 6], ['4,999', 6], ['gift', 4], ['best package', 3]], topic: 'signature',
      a: [`${P.g}. It\'s the complete honour to keep: trophy, medal, framed certificate, award letter, your film and a gift, couriered home.`], c: ['What is the Samāroh?', 'How do I pay?'] },
    { id: 'fee', k: [['where does my fee go', 9], ['where does the money go', 9], ['money go', 6], ['fee go', 6], ['charity', 6], ['profit', 5], ['why pay', 6], ['why should i pay', 7], ['why charge', 6], ['why paid', 6], ['donation', 5], ['paisa kahan', 6]], topic: 'fee',
      a: [`${FEE} We say this openly because honesty is the point 🙏`], hi: ['आपका शुल्क आपके सम्मान को बनाने और पहुँचाने, और इसे तैयार करने वाले हमारे कर्मचारियों के वेतन में जाता है। बाक़ी राशि दान (चैरिटी) में जाती है।'] },
    { id: 'film', k: [['film', 6], ['video', 5], ['documentary', 6], ['movie', 4], ['reel', 4], ['1499', 4], ['1,499', 4], ['फिल्म', 6], ['वीडियो', 5]], topic: 'film',
      a: [`${P.f}. It\'s yours to share on WhatsApp, Instagram and YouTube: a beautiful way for family and followers to see the work.`] },
    { id: 'trophy', k: [['trophy', 6], ['trophies', 6], ['award shield', 5], ['memento', 5], ['momento', 5], ['shield', 4], ['3499', 5], ['3,499', 5], ['ट्रॉफी', 6], ['ट्रॉफ़ी', 6], ['lotus arch', 6]], topic: 'trophy',
      a: [`${P.t}. The Lotus Arch is a gold-mirror arch on a teak base, with Śrīla Prabhupāda's portrait and the honoree's name in gold. It arrives with the medal, laminated certificate and ribbon-tied award letter by courier in 7–12 working days.`],
      hi: ['ट्रॉफ़ी पैकेज ₹3,499: लोटस आर्च ट्रॉफ़ी (टीक बेस पर सुनहरा आर्च, नाम सोने के अक्षरों में), मेडल, लैमिनेटेड प्रमाणपत्र और रिबन वाला सम्मान-पत्र, घर तक कूरियर, 7–12 कार्यदिवस में।'], c: ['What is the Samāroh?', 'How do I pay?'] },
    { id: 'medal', k: [['medal', 6], ['badge', 4], ['pin', 2]],
      a: ['The medal comes with Hardbound (₹1,999) and every package above it: Trophy, Signature and Sammān Samāroh.'] },
    { id: 'gita', k: [['gita', 6], ['geeta', 6], ['bhagavad', 6], ['book', 3], ['गीता', 6]],
      a: ['Signature (₹4,999) and Sammān Samāroh (₹9,999) include a token gift from us. For anything specific, message us on WhatsApp and a person will help.'] },
    { id: 'samaroh', k: [['samaroh', 6], ['samaaroh', 6], ['samroh', 6], ['lunch', 5], ['dinner', 4], ['stage', 5], ['ceremony', 6], ['event', 4], ['function', 4], ['felicitat', 6], ['program', 3], ['9999', 6], ['9,999', 6], ['speech', 4], ['address', 2], ['समारोह', 6], ['मंच', 5], ['sammelan', 4], ['in person', 4], ['live award', 5]], topic: 'samaroh',
      a: [`The Sammān Samāroh (₹9,999) is our most personal honour, held in the city of your choice. You are felicitated on stage at an event programme and give a 2-minute address to the gathering. It includes everything in Signature (trophy, medal, framed certificate, award letter, your own film and a gift from us), event photographs and a family lunch. You type your city in the form, and the date is fixed with you on WhatsApp.`],
      hi: ['सम्मान समारोह (₹9,999) हमारा सबसे ख़ास सम्मान है, आपकी पसंद के शहर में। मंच पर सम्मान, 2 मिनट का संबोधन, सिग्नेचर की सब चीज़ें (ट्रॉफ़ी, मेडल, फ़्रेम किया प्रमाणपत्र, सम्मान-पत्र, आपकी फ़िल्म, उपहार), फ़ोटो और परिवार के साथ भोजन। शहर फ़ॉर्म में लिखें; तारीख़ WhatsApp पर तय होती है।'], c: ['Can family attend?', 'When is the Samāroh?'] },
    { id: 'samaroh_when', k: [['when is the samaroh', 7], ['date of event', 6], ['event date', 6], ['ceremony date', 6], ['when is the ceremony', 7], ['when is the event', 7], ['award function date', 6], ['kab hoga', 5]],
      a: ['The Samāroh date is fixed with each honoree on WhatsApp after selection, so it suits you and your family. We don\'t publish one fixed date, because it is held in the honoree\'s own city.'] },
    { id: 'family', k: [['family', 4], ['guests', 4], ['bring', 3], ['attend', 4], ['invite', 4], ['friends', 2], ['relatives', 4], ['parivar', 4]],
      a: ['Yes, family and friends are warmly welcome at the Sammān Samāroh; it\'s a moment to share, and the package includes a family lunch on the day. Tell us roughly how many guests when we fix the date on WhatsApp.'] },
    { id: 'discount', k: [['discount', 6], ['coupon', 6], ['offer', 4], ['cheaper', 5], ['less', 2], ['reduce', 4], ['negotiat', 5], ['too costly', 6], ['expensive', 5], ['afford', 5], ['mehenga', 5], ['mehnga', 5], ['kam karo', 5], ['concession', 5], ['poor', 3], ['no money', 5]],
      a: ['We keep prices the same for everyone, so every honour is fair. If budget is a concern, the ₹499 e-certificate is just as genuine and verifiable as the others. And nominating someone deserving is itself an act of respect, and it\'s always free.'],
      hi: ['हम सबके लिए एक ही क़ीमत रखते हैं ताकि सम्मान निष्पक्ष रहे। बजट कम हो तो ₹499 का ई-प्रमाणपत्र भी उतना ही असली और वेरिफ़ाई होने वाला है। और नामांकन हमेशा मुफ़्त है।'] },
    { id: 'pay', k: [['pay', 4], ['payment', 5], ['upi', 6], ['gpay', 6], ['google pay', 6], ['phonepe', 6], ['paytm', 6], ['card', 4], ['credit card', 6], ['debit', 5], ['net banking', 6], ['bank transfer', 6], ['cash', 4], ['qr', 3], ['bhugtan', 5], ['भुगतान', 5]], topic: 'pay',
      a: ['It takes three taps. After selection we send you one personal link on WhatsApp and email. On it:\n1. Choose how your honour arrives.\n2. Tap Pay: your UPI app (GPay, PhonePe, Paytm or your bank) opens with the amount filled in.\n3. Tap "I\'ve paid".\nWe confirm it with the bank, usually within a few hours, and your certificate appears on the same link.'],
      hi: ['चयन के बाद WhatsApp पर आपका निजी भुगतान लिंक आता है, जिसमें सही राशि और UPI QR कोड होता है। किसी भी UPI ऐप (GPay, PhonePe, Paytm) से भुगतान करें और स्क्रीनशॉट WhatsApp पर भेजें।'], c: ['Is payment safe?', 'When do I get the certificate?'] },
    { id: 'paysafe', k: [['payment safe', 6], ['is it safe to pay', 7], ['secure', 4], ['otp', 5], ['card details', 5], ['bank details', 5], ['account number', 5]],
      a: ['Yes. You pay only through your own personal link after selection, with a UPI QR code that shows the exact amount. We will never ask for an OTP, PIN, card number or password, in chat or on a call. If anyone does, please don\'t share it and tell us on WhatsApp.'] },
    { id: 'payee', k: [['risabh', 7], ['bharadwaj', 7], ['different name', 6], ['whose account', 6], ['account name', 5], ['name shown', 5], ['shows a name', 5], ['idfc', 6], ['personal account', 6]],
      a: ['That\'s right: your UPI app shows the name of the account holder (IDFC FIRST Bank). That is the official collection account of the Bhaktivedanta Awards, the same one on your personal payment page. Pay only from that page, and send us the screenshot on WhatsApp.'] },
    { id: 'refund', k: [['refund', 6], ['refund policy', 9], ['money back', 6], ['return', 4], ['wapas', 5], ['paise wapas', 6], ['cancel payment', 6]],
      a: [`Refunds follow our Terms, in plain words:\n• Not selected? You never paid, so there is nothing to refund.\n• We cannot deliver what you ordered: full refund.\n• You paid twice or too much: the extra is refunded in full.\n• You cancel within 24 hours of paying, before we start making your physical honour or film: that part is refunded in full (the ₹499 e-certificate part is not, once issued).\n• Once personalised items are being made, there is no refund, but we deliver everything you paid for.\nApproved refunds reach the account you paid from within 7 working days. Full terms: ${SITE}terms.html`], c: ['Talk to a person', 'What if it arrives damaged?'] },
    { id: 'damaged', k: [['damaged', 7], ['damage', 6], ['broken', 7], ['broke', 6], ['cracked', 7], ['crack', 6], ['scratch', 6], ['arrived broken', 9], ['toota', 7], ['tut gaya', 7], ['toot gaya', 7], ['kharab', 5]],
      a: ['We are sorry it arrived like that 🙏 Please send us photos of the parcel and the item on WhatsApp within 48 hours of delivery, with your reference ID, and we will send you a free replacement.'], wa: true },
    { id: 'lost', exact: 1, k: [['lost', 7], ['lost my', 9], ['parcel lost', 9], ['not received', 7], ['not delivered', 8], ['never arrived', 8], ['did not arrive', 8], ['didnt arrive', 8], ['missing', 5], ['where is my parcel', 9], ['where is my trophy', 9], ['nahi mila', 7], ['nahi aaya', 7]],
      a: ['Your personal link shows the courier and tracking number for your parcel. If the courier has lost it, we send a free replacement. Send us your reference ID on WhatsApp and we will check with the courier right away.'], wa: true },
    { id: 'paid_twice', k: [['paid twice', 9], ['double payment', 9], ['paid two times', 9], ['paid 2 times', 9], ['extra payment', 7], ['paid extra', 8], ['wrong amount', 8], ['paid more', 7], ['paid less', 7], ['do baar', 7]],
      a: ['No problem. If you paid twice or more than your package, the extra amount is refunded in full to the account you paid from, within 7 working days. If you paid less, we will tell you the balance. Send us the payment screenshots on WhatsApp with your reference ID.'], wa: true },
    { id: 'paid_wait', k: [['i have paid', 8], ['i paid', 7], ['payment done', 8], ['paid already', 7], ['already paid', 8], ['screenshot', 7], ['nothing happened', 7], ['not confirmed', 7], ['payment not', 6], ['paisa bhej', 6], ['paise bhej', 6], ['bhej diya', 6], ['payment kar', 6]],
      a: ['Thank you 🙏 If you haven\'t already, tap "I\'ve paid" on your personal link and attach your payment screenshot there. A person checks the payment with the bank, usually within a few hours, and then your e-certificate, award letter and honoree page appear on the same link, and we message you. '], wa: true },
    { id: 'selected_next', k: [['been selected', 8], ['got selected', 8], ['i am selected', 8], ['im selected', 8], ['i was selected', 8], ['selected what', 8], ['what next', 6], ['what now', 6], ['next step', 6], ['after selection', 7], ['select ho gaya', 8], ['chayan ho gaya', 8]],
      a: ['Congratulations! 🎉 Here is what happens next:\n1. Open your personal link. It is in the message we sent you, and on your account page under My nominations.\n2. Choose how your honour arrives.\n3. Tap Pay (any UPI app), then tap "I\'ve paid".\n4. Once we confirm it, usually within a few hours, your e-certificate, award letter and honoree page appear on the same link. Physical honours are then prepared and couriered.'], c: ['When will I get it?', 'How do I pay?'] },
    { id: 'delete_data', k: [['delete my data', 9], ['delete my', 6], ['remove my', 6], ['delete my account', 9], ['delete account', 8], ['erase', 6], ['remove my page', 9], ['take down', 7], ['data delete', 8]],
      a: [`You can ask us to delete your data, or take down an honoree page, at any time. Email hello@bhaktivedantaawards.com with the subject "Delete my data" (or tell us on WhatsApp) with your name, phone and reference ID. We complete it within 30 days. Details: ${SITE}privacy.html#delete`] },
    { id: 'samaroh_change', k: [['change my samaroh date', 10], ['samaroh date', 7], ['change the date', 7], ['change date', 7], ['postpone', 7], ['reschedule', 8], ['move the date', 8], ['date change', 8], ['cannot attend', 7], ['cant attend', 7]],
      a: ['You can move your Samāroh date once, free, if you tell us at least 7 days before. If we ever have to cancel or move it, you choose a new date or a full refund. If you cancel with less than 7 days\' notice, or cannot attend, the fee is not refunded, but we still deliver your trophy, certificate, letter, film and gift.'], wa: true },
    { id: 'terms', k: [['terms', 6], ['terms and conditions', 9], ['conditions', 5], ['policy', 4], ['policies', 5]],
      a: [`Our Terms & Refund Policy explains selection, payment, delivery, refunds, damage and the Samāroh in plain words: ${SITE}terms.html. Our Privacy Policy: ${SITE}privacy.html`] },
    { id: 'when_pay', k: [['when do i pay', 7], ['pay first', 6], ['advance', 5], ['before selection', 6], ['pay later', 5], ['pehle paisa', 6]],
      a: ['Only after selection. Nominating is free; once your nomination is selected, you receive the payment link on WhatsApp for the package you chose. Never before.'] },
    { id: 'invoice', k: [['invoice', 5], ['receipt', 5], ['bill', 4], ['gst', 5], ['tax', 4]],
      a: ['Yes, a receipt is provided for every payment. If you need an invoice with your organisation\'s details, message us on WhatsApp after paying.'], wa: true },

    // —— delivery & verification ——
    { id: 'delivery', k: [['delivery', 5], ['deliver', 5], ['shipping', 5], ['ship', 4], ['courier', 6], ['dispatch', 5], ['when will i get', 8], ['when will i receive', 8], ['when will it arrive', 8], ['when do i get', 7], ['how long will it take', 7], ['how long does it take', 7], ['what do i get', 8], ['what will i get', 8], ['what do i receive', 8], ['how many days', 5], ['tracking', 5], ['track', 3], ['arrive', 4], ['kab milega', 6], ['kab aayega', 6], ['milega', 3]], topic: 'delivery',
      a: ['Here is what you receive, and when, once your payment is confirmed:\n• E-certificate, award letter and your official honoree page: at once, on your personal link\n• Hardbound, Trophy and Signature: couriered within India in 7–12 working days, with tracking on your personal link\n• Feature Film: 5–7 days after we receive your photos\n• Written feature with photos of your work, on our website and Instagram: within about 7 days'],
      hi: ['भुगतान होते ही ई-प्रमाणपत्र और सम्मान-पत्र तैयार। हार्डबाउंड, ट्रॉफ़ी और सिग्नेचर 7–12 कार्यदिवस में कूरियर से, आपके निजी लिंक पर ट्रैकिंग के साथ। फ़िल्म 5–7 दिन में।'] },
    { id: 'verify', k: [['verify', 6], ['verification', 6], ['check certificate', 6], ['authentic', 5], ['certificate id', 6], ['qr', 4], ['scan', 4], ['validate', 5], ['jaanch', 4]], topic: 'verify',
      a: [`Every certificate has a unique ID like BVA-27-0001 and a QR code. Scan the QR, or enter the ID at ${SITE}#verify, and it opens the honoree's official page on this website. A fake can't pass this check.`], c: ['Is it genuine?'] },
    { id: 'profile', k: [['profile page', 6], ['honoree page', 6], ['my page', 5], ['official page', 6], ['website page', 5], ['share', 3], ['linkedin', 4]],
      a: ['Every honoree gets an official profile page on this website, with their photo, honour and citation. It\'s where the certificate\'s QR code leads, and it\'s perfect to share on WhatsApp, LinkedIn and Instagram.'] },
    { id: 'honorees', k: [['honorees', 6], ['honourees', 6], ['winner', 6], ['who won', 6], ['last year', 5], ['won', 3], ['past winners', 6], ['awardees', 6], ['who got', 5], ['list of', 4], ['previous', 4], ['famous', 4], ['celebrit', 5], ['examples', 4]],
      a: ['You can see our honorees in the moving photo strip on the home page and on the "Our Honorees" page; tap any photo to open their official page. This is our first year, so the list is growing every month.'] },
    { id: 'certificate', k: [['certificate', 4], ['certificat', 4], ['praman patra', 5], ['प्रमाणपत्र', 5], ['sample', 3], ['looks like', 4], ['design', 3]],
      a: ['The certificate is an elegant A4 design in maroon and gold, with the honour, the honoree\'s name and citation, a unique ID and a QR code for verification. You can see a sample in the "Verify" section of this website.'] },
    { id: 'media', k: [['newspaper', 5], ['media', 5], ['press', 5], ['tv', 4], ['news coverage', 6], ['publicity', 5], ['famous', 2], ['akhbar', 5]],
      a: ['We don\'t promise media coverage; we\'d rather be honest. What every honoree does get is an official, verifiable page on this website and beautiful material (certificate, photos, film) to share. Many honorees share these with local media themselves.'] },
    { id: 'photos', k: [['photographs', 5], ['photographer', 5], ['pictures of event', 6], ['event photos', 6]],
      a: ['Yes, event photographs are included with the Sammān Samāroh and shared with you after the ceremony.'] },

    // —— the six honours ——
    { id: 'honours', k: [['six honour', 7], ['6 honour', 7], ['categories', 6], ['category', 5], ['types of award', 6], ['which awards', 5], ['list of award', 6], ['honours', 5], ['awards list', 6], ['puraskar', 4], ['samman', 4], ['which honour', 6], ['which award', 6], ['kaun sa award', 6], ['सम्मान', 4]], topic: 'honours',
      a: [`There are six honours:\n• ${hon('seva')}\n• ${hon('vidya')}\n• ${hon('yuva')}\n• ${hon('gaurav')}\n• ${hon('prerana')}\n• ${hon('vibhuti')}\nTell me about the person and I'll suggest the best fit.`],
      hi: ['छह सम्मान हैं:\n• सेवा रत्न पुरस्कार: समाजसेवा\n• विद्या गौरव सम्मान: शिक्षक और विद्वान\n• युवा प्रतिभा पुरस्कार: 30 से कम उम्र\n• गौरव पुरस्कार: पेशे, उद्यम या कला में उत्कृष्टता\n• प्रेरणा पुरस्कार: मार्गदर्शक और प्रेरक\n• विभूति सम्मान: जीवनभर का योगदान\nव्यक्ति के बारे में बताइए, मैं सही सम्मान सुझाऊँगा।'],
      c: ['Which honour fits a teacher?', 'Which honour fits a doctor?', 'Which honour fits a young achiever?'] },
    { id: 'h_seva', k: [['seva ratna', 7], ['sewa ratna', 7]], a: [`The ${hon('seva')}. It honours people who give their time and heart to others: running a free kitchen, a clinic, a shelter, or years of quiet volunteering.`] },
    { id: 'h_vidya', k: [['vidya gaurav', 7], ['vidya', 4]], a: [`The ${hon('vidya')}. It suits teachers at any level, from village schools to universities, as well as researchers, writers and those who spread values through knowledge.`] },
    { id: 'h_yuva', k: [['yuva pratibha', 7], ['yuva', 4], ['pratibha', 3]], a: [`The ${hon('yuva')}. It celebrates young people who already serve or excel: in studies, sport, art, enterprise or community work.`] },
    { id: 'h_gaurav', k: [['utkars', 7], ['utkarsh puraskar', 8], ['excellence award', 6], ['gaurav puraskar', 6]], a: [`The ${hon('gaurav')}. It is for professionals, entrepreneurs, artists and craftspeople whose excellence is built on integrity.`] },
    { id: 'h_prerana', k: [['prerana', 6], ['preran', 6], ['inspire', 3]], a: [`The ${hon('prerana')}. It honours those whose example lifts others: spiritual and value educators, mentors and coaches, and women leading change.`] },
    { id: 'h_vibhuti', k: [['vibhuti', 7], ['lifetime', 5], ['lifetime achievement', 7]], a: [`The ${hon('vibhuti')}. It is our highest honour, for eminent personalities and elders whose whole life has been a contribution.`] },

    // —— contact ——
    { id: 'human', k: [['talk to a person', 7], ['talk to person', 7], ['human', 5], ['real person', 6], ['call', 4], ['phone', 4], ['number', 3], ['contact', 5], ['whatsapp', 5], ['agent', 4], ['customer care', 6], ['support', 4], ['helpline', 6], ['baat', 4], ['बात', 4], ['email', 4], ['mail', 3]],
      a: ['Of course. Our team is happy to help you personally on WhatsApp, usually within minutes during the day. You can also write to hello@bhaktivedantaawards.com.'], hi: ['ज़रूर। हमारी टीम WhatsApp पर आपकी मदद करेगी, दिन में आमतौर पर कुछ ही मिनटों में। ईमेल: hello@bhaktivedantaawards.com'], wa: true },
    { id: 'social', k: [['instagram', 5], ['insta', 5], ['facebook', 5], ['youtube', 4], ['social media', 5], ['follow', 3]],
      a: ['Follow us on Instagram for honoree stories and each month\'s nominations; the link is at the bottom of this page. Our posts carry the same maroon-and-gold look as this website.'] },
    { id: 'partner', k: [['partner', 5], ['sponsor', 6], ['collaborat', 6], ['tie up', 6], ['associate', 4], ['franchise', 6], ['business opportunity', 6]],
      a: ['We\'d love to hear from you. Please write to hello@bhaktivedantaawards.com or message us on WhatsApp with a few lines about your organisation and the idea.'], wa: true },
    { id: 'job', k: [['job', 5], ['volunteer', 5], ['internship', 6], ['work with you', 6], ['career', 5], ['hiring', 5], ['join your team', 6], ['naukri', 5]],
      a: ['Thank you for wanting to help 🙏 Write to hello@bhaktivedantaawards.com with a little about yourself and how you\'d like to serve.'] },
    { id: 'privacy', k: [['privacy', 6], ['my data', 6], ['personal data', 6], ['information safe', 6], ['spam', 4], ['share my number', 6]],
      a: [`Your details are used only to review the nomination, contact you about it and deliver your honour. We never sell them, and your honoree page shows only what you approve: name, photo, honour and citation. You can ask us to delete your data at any time. Full policy: ${SITE}privacy.html`], c: ['How do I delete my data?'] },
    { id: 'language', k: [['in hindi', 7], ['hindi me', 7], ['hindi mein', 7], ['in odia', 7], ['odia re', 7], ['in english', 7], ['hindi', 5], ['odia', 4], ['oriya', 4], ['bengali', 4], ['language', 5], ['bhasha', 5], ['english', 3]],
      a: ['You can write to me in English, हिन्दी or ଓଡ଼ିଆ, and the nomination form accepts stories in any language. Our team on WhatsApp speaks English, Hindi and Odia.'],
      hi: ['ज़रूर, अब से मैं हिन्दी में जवाब दूँगा 🙏 पूछिए, क्या जानना चाहेंगे: सम्मान, पैकेज या नामांकन?'], or: ['ନିଶ୍ଚୟ 🙏 ପଚାରନ୍ତୁ, ମୁଁ ସାହାଯ୍ୟ କରିବି।'] },
  ];

  /* ---------- entities ---------- */
  const PROF = [
    ['vidya', /\b(teach|teacher|professor|lecturer|principal|tutor|educator|scholar|writer|author|poet|researcher|librarian|shikshak|adhyapak|guru ji|शिक्षक|अध्यापक|ଶିକ୍ଷକ)/],
    ['seva', /\b(doctor|nurse|social work|ngo|volunteer|sevak|sewak|seva|sewa|feed|kitchen|blood|donat|charity|health worker|asha|anganwadi|police|soldier|army|firefight|samaj sev|समाजसेव|डॉक्टर)/],
    ['yuva', /\b(student|young|youth|teen|topper|school kid|college kid|yuva|under 30|युवा)/],
    ['gaurav', /\b(chess|champion|sport|cricketer|singer|dancer|musician|painter|actor|sculptor|craft|entrepreneur|businessm|businessw|business|founder|startup|engineer|lawyer|advocate|ca |chartered|architect|athlete|sportsm|sportsw|player|chef|farmer|kisan|scientist|designer|photographer|journalist|कलाकार|किसान)/],
    ['prerana', /\b(mentor|coach|motivat|spiritual|monk|priest|pujari|preach|counsel|life coach|yoga|woman|women|mother|homemaker|housewife|mahila|प्रेरक|महिला)/],
    ['vibhuti', /\b(retired|elder|senior citizen|lifetime|veteran|grandfather|grandmother|dadaji|dadi|nana|nani|70 years|80 years|90 years|freedom fighter)/],
  ];
  const SHOW = { teach: 'teacher', ngo: 'NGO leader', 'social work': 'social worker', feed: 'someone who feeds others', kitchen: 'someone who runs a kitchen for others', blood: 'blood donor', donat: 'donor', charity: 'charity worker', seva: 'sevak', sewa: 'sevak', 'samaj sev': 'social worker', businessm: 'businessman', businessw: 'businesswoman', business: 'business leader', craft: 'craftsperson', motivat: 'motivational speaker', spiritual: 'spiritual teacher', preach: 'preacher', counsel: 'counsellor', woman: 'woman leader', women: 'woman leader', mahila: 'woman leader', sportsm: 'sportsman', sportsw: 'sportswoman', sport: 'sportsperson', firefight: 'firefighter', retired: 'retired elder', elder: 'elder', 'senior citizen': 'senior citizen', lifetime: 'lifetime of service', young: 'young achiever', youth: 'young achiever', teen: 'teenager', yuva: 'young achiever', 'under 30': 'young achiever', 'school kid': 'school student', 'college kid': 'college student', asha: 'ASHA worker', anganwadi: 'Anganwadi worker', ca: 'chartered accountant', chartered: 'chartered accountant', 'health worker': 'health worker', 'life coach': 'life coach', pujari: 'priest', kisan: 'farmer', 'freedom fighter': 'freedom fighter', chess: 'chess player', champion: 'champion', homemaker: 'homemaker', housewife: 'homemaker', motivat: 'motivational speaker' };
  const an = w => ((/^[aeiou]/i.test(w) && !/^(uni|eu)/i.test(w)) || /^(NGO|MLA|MP )/.test(w) ? 'an ' : 'a ') + w;
  const WHY = { vidya: 'it honours those who spread knowledge and values', seva: 'it honours those who serve, heal and feed others', yuva: 'it celebrates achievers under 30', gaurav: 'it honours excellence in a profession, enterprise or art, built with integrity', prerana: 'it honours those whose example inspires others', vibhuti: 'it honours a lifetime of contribution' };
  function profession(qn) { for (const [k, re] of PROF) { const m = qn.match(re); if (m) return [k, m[1].trim()]; } return null; }
  function city(q) {
    const list = window.SAM_CITIES || []; const qn = strip(q.toLowerCase());
    let best = null; for (const c of list) { const n = strip(String(c).split(',')[0].toLowerCase()); if (n.length >= 3 && new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(qn)) { if (!best || n.length > best[1].length) best = [String(c).split(',')[0], n]; } }
    return best && best[0];
  }

  /* ---------- small computations that make it feel alive ---------- */
  function compute(q) {
    const m = q.replace(/[x×]/g, '*').replace(/÷/g, '/').match(/^\s*(?:what\s*is|whats|calculate|solve)?\s*(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)\s*\??\s*$/i);
    if (m) { const a = +m[1], b = +m[3]; const r = { '+': a + b, '-': a - b, '*': a * b, '/': b ? a / b : NaN }[m[2]]; if (isFinite(r)) return `That's ${+r.toFixed(4)} 😊 Now, can I help you with an honour?`; }
    if (/\b(what('?s| is) the (date|day|time)|today'?s date|aaj kya|aaj ki tarikh)\b/i.test(q)) {
      const d = new Date(); return `It's ${d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} 🙏 Nominations for 2027 are open now.`;
    }
    return null;
  }

  let last = null;   // previous matched intent, for follow-ups
  function score(qn, words) {
    let best = null, second = 0;
    for (const it of I) {
      const got = it.k.map(([t, w]) => [t, w, has(qn, words, t, it.exact)]).filter(x => x[2]);
      const by = {};   // one score per word of the question: "samaroh", "samaaroh" and "samroh" all matching one word count once
      for (const [t, w, at] of got) if (!got.some(([u]) => u !== t && u.includes(t))) by[at] = Math.max(by[at] || 0, w);
      let s = 0, hits = 0; for (const k in by) { s += by[k]; hits++; }
      if (!s) continue;
      if (it.max && words.length > it.max + 1) s *= 0.35;          // "hi" inside a long question shouldn't win
      s += hits > 1 ? 0.5 * (hits - 1) : 0;
      if (!best || s > best.s) { second = best ? best.s : 0; best = { it, s }; } else if (s > second) second = s;
    }
    if (best && ['price', 'recommend', 'certificate', 'honours', 'nominate'].includes(best.it.id)) {   // "how much is the trophy" → trophy
      for (const id of ['free', 'fee', 'signature', 'trophy', 'film', 'samaroh', 'hardbound', 'ecert', 'medal', 'gita', 'abroad', 'recommend', 'h_seva', 'h_vidya', 'h_yuva', 'h_gaurav', 'h_prerana', 'h_vibhuti']) {
        if (id === best.it.id) continue; const it = I.find(x => x.id === id); if (!it) continue;
        const got = it.k.filter(([t]) => has(qn, words, t)); const sc = got.reduce((a, [, w]) => a + w, 0);
        if (sc >= 4 && !(id === 'recommend' && best.it.id !== 'price')) return { it, s: best.s, margin: 1 };
      }
    }
    return best ? { ...best, margin: best.s - second } : null;
  }
  let lang = null;   // sticky: once someone asks for Hindi / Odia (or writes in it), keep answering in it
  function say(it, q) {
    const qn = norm(q);
    if (/ (hindi|हिन्दी|हिंदी) /.test(qn) || /[\u0900-\u097f]/.test(q)) lang = 'hi';
    else if (/ (odia|oriya) /.test(qn) || /[\u0b00-\u0b7f]/.test(q)) lang = 'or';
    else if (/ english /.test(qn)) lang = null;
    const L = lang || (isOdia(q) ? 'or' : isHindi(q) ? 'hi' : null);
    const v = (L === 'or' && it.or) || ((L === 'hi' || L === 'or') && it.hi) || it.a;
    return { a: pick(v, it.id + (v === it.a ? '' : 'x')), wa: !!it.wa, chips: it.c || [], intent: it.id };
  }

  function reply(q) {
    const raw = String(q || '').trim(); const qn = norm(raw); const words = qn.trim().split(' ').filter(Boolean);
    if (!words.length) return { a: 'Ask me anything about the Bhaktivedanta Awards 🙏', chips: ['How does it work?'], intent: 'empty', score: 0 };
    const calc = compute(raw); if (calc) return { a: calc, intent: 'compute', score: 9, chips: ['How does it work?'] };

    // certificate / reference IDs
    const cid = raw.toUpperCase().match(/\bBVA-\d{2}-\d{3,5}\b/);
    if (cid) return { a: `To verify ${cid[0]}, open ${SITE}?id=${cid[0]}. If the certificate is genuine, it opens the honoree's official page.`, intent: 'verify_id', score: 9 };
    const ref = raw.toUpperCase().match(/\bBVA[A-Z0-9]{5,9}\b/);
    if (ref) return { a: `Your personal link is ${SITE}?pay=${ref[0]}. It shows the latest status of the nomination and, once paid, your honour ready to download.`, intent: 'ref', score: 9 };

    let r = score(qn, words);
    const prof = profession(qn), cty = city(raw), age = (raw.match(/\b(\d{1,2})\s*(?:years?|yrs?|y\/o|saal|sal|वर्ष)\b/i) || raw.match(/\b(?:is|aged?|age|umar|umra)\s*(\d{1,2})\b/i) || [])[1];

    // "which honour for a doctor" / "my mother is a teacher" → recommendation
    if (prof && (!r || ['honours', 'eligible', 'other', 'self', 'nominate', 'recommend', 'about', 'ack', 'yes'].includes(r.it.id) || r.s < 6)) {
      const [k, word] = prof; let extra = '';
      if (age && +age < 30 && k !== 'yuva') extra = ` And since they are under 30, the ${HON.yuva[0]} is also a lovely fit.`;
      if (age && +age >= 65 && k !== 'vibhuti') extra = ` After so many years, the ${HON.vibhuti[0]} could fit too.`;
      last = I.find(x => x.id === 'honours');
      const who = SHOW[word] || word.replace(/s$/, '');
      return { a: `For ${/^(someone|lifetime)/.test(who) ? who : an(who)}, the ${HON[k][0]} fits best: ${WHY[k]}.${extra} Our team confirms the final honour on selection. Shall we start the free nomination?`, chips: ['Start a nomination', 'What do the packages include?'], intent: 'fit_' + k, score: 8 };
    }
    if (age && (!r || r.s < 5)) {
      const n = +age; const k = n < 30 ? 'yuva' : n >= 65 ? 'vibhuti' : null;
      if (k) return { a: `At ${n}, the ${HON[k][0]} is a natural fit: ${WHY[k]}. Tell me a little about their work and I can say more.`, intent: 'age_' + k, score: 7, chips: ['Start a nomination'] };
    }
    // a city: the Samāroh can come to them
    if (cty && (!r || ['samaroh', 'where', 'samaroh_when', 'family', 'about'].includes(r.it.id) || r.s < 5)) {
      last = I.find(x => x.id === 'samaroh');
      return { a: `Yes, the Sammān Samāroh can be held in ${cty} 🙏 The honoree is felicitated on stage there, with a 2-minute address, everything in Signature, event photographs and a family lunch, for ₹9,999. Just type ${cty} as your city in the form, and we fix the date with you on WhatsApp.`, intent: 'samaroh_city', score: 8, chips: ['Start a nomination', 'Can family attend?'] };
    }
    // short follow-ups ("how much?", "when?", "and that?") carry the previous topic
    if (last && words.length <= 5 && (!r || r.s < 6 || ['price', 'delivery', 'ack', 'yes'].includes(r.it.id))) {
      const fu = /\b(how much|price|cost|kitna|kitne|fee|rate)\b/.test(qn) ? 'price' : /\b(when|kab|how long|days|time)\b/.test(qn) ? 'when' : /\b(what|kya|more|details|explain|include|and)\b/.test(qn) ? 'more' : null;
      if (fu) {
        const t = last.topic || last.id;
        const map = { price: { trophy: 'trophy', signature: 'signature', film: 'film', samaroh: 'samaroh', hardbound: 'hardbound', ecert: 'ecert' }, when: { samaroh: 'samaroh_when', trophy: 'delivery', signature: 'delivery', film: 'delivery', hardbound: 'delivery', ecert: 'delivery', pay: 'delivery', nominate: 'review', review: 'review' }, more: { trophy: 'trophy', film: 'film', samaroh: 'samaroh', honours: 'honours', price: 'recommend', pay: 'paysafe' } };
        const id = (map[fu] || {})[t]; const it = id && I.find(x => x.id === id);
        if (it) { last = it; return { ...say(it, raw), score: 6 }; }
      }
    }
    if (r && r.s >= 2) { last = r.it; return { ...say(r.it, raw), score: r.s }; }

    // nothing matched: answer helpfully rather than "I don't know"
    if (/\?|\b(what|how|why|when|where|who|which|can|is|are|do|does|kya|kaise|kyu|kab|kahan|kaun)\b/.test(qn)) {
      return { a: 'I\'m not completely sure I understood. I can help with the six honours, what each package includes, how nominating works, payments and delivery, or verifying a certificate. For anything else, our team will answer personally on WhatsApp 🙏', wa: true, chips: ['How does it work?', 'What do the packages include?', 'Tell me about the six honours'], intent: 'unknown', score: 0 };
    }
    return { a: 'Thank you for sharing that 🙏 Would you like to honour someone? Tell me a little about them, or tap "Nominate now" to begin, free.', chips: ['Which honour fits?', 'Is nominating free?'], intent: 'statement', score: 0 };
  }

  window.BVA_KB = { reply, reset() { last = null; }, intents: I.length };
})();
