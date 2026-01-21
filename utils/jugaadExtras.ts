
/**
 * Synthetic Pressure Cooker Whistle using Web Audio API
 */
export const playCookerWhistle = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'triangle';
    // Starting at a high frequency and sweeping up like a real whistle
    oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(3000, audioCtx.currentTime + 1.5);

    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 1.5);
  } catch (e) {
    console.error("Audio context blocked or not supported", e);
  }
};

/**
 * Spice Confetti: Rains down Indian kitchen emojis
 */
export const triggerSpiceConfetti = () => {
  const spices = ['🌶️', '🌿', '🧅', '🧄', '🧂', '🥘', '🥄'];
  const count = 40;

  for (let i = 0; i < count; i++) {
    const spice = document.createElement('div');
    spice.innerText = spices[Math.floor(Math.random() * spices.length)];
    spice.style.position = 'fixed';
    spice.style.left = Math.random() * 100 + 'vw';
    spice.style.top = '-50px';
    spice.style.fontSize = Math.random() * 20 + 20 + 'px';
    spice.style.zIndex = '9999';
    spice.style.pointerEvents = 'none';
    spice.style.transition = `transform ${Math.random() * 2 + 2}s linear, opacity 2s`;
    
    document.body.appendChild(spice);

    // Physics "Jugaad"
    requestAnimationFrame(() => {
      spice.style.transform = `translateY(110vh) rotate(${Math.random() * 360 * 2}deg)`;
      spice.style.opacity = '0';
    });

    setTimeout(() => {
      spice.remove();
    }, 4000);
  }
};
