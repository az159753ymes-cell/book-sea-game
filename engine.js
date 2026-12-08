(function (root) {
  'use strict';
  function shuffled(items, random = Math.random) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function makeSectors(books, random = Math.random) {
    const weights = books.map(() => .7 + random() * .8);
    const total = weights.reduce((a, b) => a + b, 0);
    let start = -Math.PI / 2;
    return shuffled(books, random).map((book, i) => {
      const end = start + weights[i] / total * Math.PI * 2;
      const sector = { book, start, end };
      start = end;
      return sector;
    });
  }
  function hitSector(x, y, sectors) {
    if (x*x + y*y > 1) return null;
    let angle = Math.atan2(y, x);
    if (angle < -Math.PI / 2) angle += Math.PI * 2;
    return sectors.find(s => angle >= s.start && angle < s.end) || sectors[0];
  }
  function dartLanding(start, end, width, height, duration = 400) {
    // Project the swipe into the board plane. Faster throws fly a little higher.
    const dx = (end.x - start.x) / width;
    const dy = (end.y - start.y) / height;
    const speed = Math.max(0, -dy) / Math.max(.12, duration / 1000);
    const lift = Math.max(-.15, Math.min(.24, (speed - .75) * .18));
    return { x: dx * 3.1, y: 1.65 + dy * 4.3 - lift };
  }
  class Game {
    constructor(now = () => performance.now(), random = Math.random) {
      this.now = now; this.random = random; this.phase = 'idle';
      this.score = 0; this.index = 0; this.questions = []; this.reason = ''; this.timeLeft = 0;
    }
    start(book) {
      if (!book.questions.length) throw new Error('沒有可用題目');
      this.book = book; this.questions = shuffled(book.questions, this.random);
      this.index = 0; this.score = 0; this.reason = '';
      this.timeLeft = 60000; this.deadline = this.now() + this.timeLeft; this.phase = 'playing';
    }
    get question() { return this.questions[this.index]; }
    get remaining() { return this.phase === 'playing' ? Math.max(0, this.deadline - this.now()) : this.timeLeft; }
    tick() {
      if (this.phase === 'playing' && this.remaining <= 0) this.finish('時間到');
      return this.phase;
    }
    freeze() {
      this.tick();
      if (this.phase === 'playing') { this.timeLeft = this.remaining; this.phase = 'frozen'; }
    }
    reveal() { this.tick(); if (this.phase === 'frozen') this.phase = 'revealed'; }
    judge(correct) {
      this.tick(); if (this.phase !== 'revealed') return false;
      if (!correct) { this.finish('選手全數淘汰'); return true; }
      this.score++;
      if (this.index + 1 >= this.questions.length) this.finish('本書題目已答完');
      else { this.index++; this.deadline = this.now() + this.timeLeft; this.phase = 'playing'; }
      return true;
    }
    finish(reason) {
      if (this.phase === 'ended') return;
      this.timeLeft = this.remaining;
      this.reason = reason; this.phase = 'ended';
    }
  }
  const api = { Game, shuffled, makeSectors, hitSector, dartLanding };
  if (typeof module !== 'undefined') module.exports = api;
  else root.BookSea = api;
})(typeof window === 'undefined' ? globalThis : window);
