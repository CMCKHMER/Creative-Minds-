/* Recorded RPG lines, with device speech for dynamic or unrecorded text. */
(function (root) {
  'use strict';
  const clips = Object.freeze({
    'Hello! Welcome to Phum Lotus Village! My name is Dara. Say hello and tell me your name!': 'dara-welcome.mp3',
    "That's wonderful! Why are you happy today?": 'dara-happy.mp3',
    'Oh, I understand! What helps you relax when you feel tired?': 'dara-tired.mp3',
    'Welcome to Phsar Market! We have sweet mangoes, red dragonfruit, and cold iced coffee. What would you like to order?': 'maly-welcome.mp3',
    'Oh! Thank goodness — you brought Little Bopha back safely! Can you tell me where you found her?': 'maly-bopha.mp3',
    "That's only 4,000 riel — one dollar! Here is your fresh treat. How do you reply politely?": 'maly-cost.mp3',
    'Wonderful polite English! Try the Market Quick-Order Rush cart nearby anytime for bonus coins!': 'maly-farewell.mp3',
    'Crystal clear directions! You sound like a true city navigator!': 'rithy-directions.mp3',
    'Excuse me... I got lost chasing a blue butterfly. Can you help me?': 'bopha-lost.mp3',
    'My name is Bopha! My Auntie Maly sells sweet mangoes at Phsar Market! Will you walk with me there?': 'bopha-help.mp3',
    'Thank you! Walk east back to Phsar Market and tell Auntie Maly you found me!': 'bopha-thanks.mp3',
    "Wonderful topic! Now give one reason why visitors from around the world should visit Cambodia!": "teacher-topic.mp3",
    "Ooh, I'm writing that in my notebook! Who should we interview next — Elder Vanna or Channary?": "sopheak-follow.mp3",
    "Teamwork makes speaking easy! See you around campus!": "sopheak-wrap.mp3",
    "The lotus grows from muddy water yet blooms clean and bright — just like learning a new language step by step. What have you learned today?": "vanna-wisdom.mp3",
    "Wise words! Hint from an old friend: look northeast past the tall palms to discover our Hidden Lotus Sanctuary!": "vanna-wrap.mp3",
    "Good morning! My name is Sam and I love learning English.": "daily-introduction.mp3",
    "Excuse me, how much is one sweet mango and iced coffee?": "daily-order.mp3",
    "Go straight ahead and turn left near the lotus pond.": "daily-directions.mp3",
    "I am excited to celebrate Bon Om Touk with my family!": "daily-festival.mp3",
    "I would like two sweet mangoes, please.": "mini-mango.mp3",
    'Welcome back, friend! How are you feeling today?': 'dara-back.mp3',
    'Nice to meet you, friend! How are you feeling today?': 'dara-ask-mood.mp3',
    'Awesome English, friend! Head south to Phsar Market to meet Auntie Maly, or east to Champa School!': 'dara-wrap.mp3',
    'Bless your kind heart, friend! You comforted Bopha and walked her right home. Here are 40 bonus coins and my deepest thanks!': 'maly-bopha-thanks.mp3',
    "Hey there, friend! Hop in Uncle Rithy's tuk-tuk! Where do you want to go today?": 'rithy-start.mp3',
    'Good day, friend! Ready for our Champa School English Project? Tell me your favorite place in our town!': 'leakhena-start.mp3',
    'A+ speaking presentation, friend! Remember to check Sopheak nearby to finish your team notes!': 'leakhena-wrap.mp3',
    'Now speak a warm wish for your friends, family, or Cambodia to make the festival lanterns shine!': 'channary-wish.mp3',
    'Your wish lit up the night sky! Tap the 3 Wish Lanterns by the water to release them too!': 'channary-wrap.mp3',
    'You are a true Cambodian English Ambassador! Enjoy +120 bonus XP and the Golden Lotus Crest!': 'arun-wrap.mp3',
    "Hey friend! I'm making a class poster about daily English. What do you like doing after school?": 'sopheak-start.mp3',
    'Peace be with you, friend. Welcome to Wat Santipheap Gardens. Would you like to ask me a question about the lotus flower?': 'vanna-start.mp3',
    'Yay, friend! Thank you again for helping me! Look how pretty the riverboats are!': 'bopha-done.mp3',
    'Happy Bon Om Touk, friend! Tonight we celebrate with boat races and glowing lanterns! What do you see around the plaza?': 'channary-start.mp3',
    'Remarkable! You discovered the Hidden Lotus Sanctuary, friend! Tell me a short story about your adventure across Cambodia today!': 'arun-start.mp3',
    'Welcome back, friend! Would you like another sweet sweet mango or an iced coffee today?': 'maly-again-mango.mp3',
    'Welcome back, friend! Would you like another sweet dragonfruit or an iced coffee today?': 'maly-again-dragon.mp3',
    'Welcome back, friend! Would you like another sweet iced coffee or an iced coffee today?': 'maly-again-coffee.mp3',
    'One fresh sweet mango coming right up! Ask me how much it costs!': 'maly-price-mango.mp3',
    'One fresh dragonfruit coming right up! Ask me how much it costs!': 'maly-price-dragon.mp3',
    'One fresh iced coffee coming right up! Ask me how much it costs!': 'maly-price-coffee.mp3',
    "Great choice! Let's practice giving clear directions to Festival Plaza. Tell me which way to turn!": 'rithy-dir-festival.mp3',
    "Great choice! Let's practice giving clear directions to Mekong Park. Tell me which way to turn!": 'rithy-dir-park.mp3',
    "Great choice! Let's practice giving clear directions to Wat Santipheap Temple. Tell me which way to turn!": 'rithy-dir-temple.mp3',
    'Can I have one iced coffee with milk?': 'mini-coffee.mp3',
    'How much is this fresh coconut?': 'mini-coconut.mp3',
    'Thank you very much! Have a nice day!': 'mini-krama.mp3',
    'What a sunny morning!': 'amb-dara-1.mp3',
    'Let’s practice English!': 'amb-dara-2.mp3',
    'Hi neighbor!': 'amb-dara-3.mp3',
    'Fresh sweet mangoes!': 'amb-maly-1.mp3',
  });

  function create() {
    let current = null;
    let generation = 0;
    function stop() {
      generation++;
      const old = current;
      current = null;
      if (!old) return;
      if (old.audio) {
        old.audio.onended = old.audio.onerror = null;
        try { old.audio.pause(); } catch (_) { /* already stopped */ }
      } else if (root.speechSynthesis) {
        try { root.speechSynthesis.cancel(); } catch (_) { /* unavailable */ }
      }
      if (old.onEnd) old.onEnd();
    }
    function play(text, options) {
      stop();
      const settings = options || {};
      const id = generation;
      let finished = false;
      function end() {
        if (id !== generation || finished) return;
        finished = true;
        current = null;
        if (settings.onEnd) settings.onEnd();
      }
      function deviceVoice() {
        if (id !== generation || finished) return;
        if (!root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== 'function') { end(); return; }
        try {
          const utterance = new root.SpeechSynthesisUtterance(text);
          utterance.lang = 'en-US';
          utterance.pitch = settings.pitch || 1;
          utterance.rate = settings.slow ? 0.72 : (settings.rate || 0.96);
          utterance.onend = utterance.onerror = end;
          current = { utterance, onEnd: settings.onEnd };
          root.speechSynthesis.speak(utterance);
        } catch (_) { end(); }
      }
      if (settings.onStart) settings.onStart();
      let file = clips[text];
      if (!file && settings.name) {
        // Lines recorded with a generic "friend" vocative still play a human
        // voice; the player's actual name is only ever spoken by device TTS.
        const alt = text.split(settings.name).join('friend').replace(/Last time you felt (?:tired|happy)\. /, '');
        file = clips[alt];
      }
      if (!file || typeof root.Audio !== 'function') { deviceVoice(); return; }
      let audio;
      try {
        audio = new root.Audio('./voice-quest-audio/' + file);
        audio.playbackRate = settings.slow ? 0.75 : 1;
        current = { audio, onEnd: settings.onEnd };
        audio.onended = end;
        let failed = false;
        function fallback() {
          if (failed || finished || id !== generation) return;
          failed = true;
          audio.onended = audio.onerror = null;
          try { audio.pause(); } catch (_) { /* unavailable */ }
          deviceVoice();
        }
        audio.onerror = fallback;
        const promise = audio.play();
        if (promise && typeof promise.catch === 'function') promise.catch(fallback);
      } catch (_) {
        if (audio) { audio.onended = audio.onerror = null; try { audio.pause(); } catch (_) { /* unavailable */ } }
        deviceVoice();
      }
    }
    return Object.freeze({ play, stop });
  }
  root.CMCVoiceQuestSpeech = Object.freeze({ create, clips });
})(window);
