// Đoán kiểu game puzzle theo tên. Thứ tự quan trọng: luật đầu tiên khớp sẽ được dùng.
window.GENRES = [
  ['screw', 'Screw / Nuts & Bolts', /\b(screw|nuts?|bolts?|pin out|unscrew)\b/i],
  ['yarn', 'Yarn / Rope / Tangle', /\b(yarn|rope|tangle|knot|wool|thread|untangle|twist)\b/i],
  ['word', 'Word / Crossword', /\b(word|words|crossword|wordle|letters?|spelling|anagram|wordscapes)\b/i],
  ['sort', 'Sort / Tidy', /\b(sort|sorting|tidy|organi[sz]e|declutter|pack the|cleaning|goods|color slide|room|mess|stack)\b/i],
  ['merge', 'Merge / 2048', /\b(merge|2048|fusion)\b/i],
  ['jam', 'Jam / Parking / Bus', /\b(jam|parking|bus|car out|traffic|seat|escape car|unblock)\b/i],
  ['tile', 'Tile / Triple match', /\b(tiles?|triple|mahjong|match 3d|zen match|goods match|tile)\b/i],
  ['block', 'Block puzzle', /\b(block|blocks|tetris|brick|woodoku|cube)\b/i],
  ['match3', 'Match-3 / Bubble', /\b(crush|match-?3|match three|bubble|candy|gems?|jewels?|blast|pop|cookie|gardenscapes|homescapes|royal match)\b/i],
  ['solitaire', 'Solitaire / bài', /\b(solitaire|spider|klondike|freecell|tripeaks|pyramid|cards?|patience)\b/i],
  ['find', 'Tìm đồ / Tìm điểm khác', /\b(find|hidden|spot|differences?|seek|search|i spy|objects?)\b/i],
  ['jigsaw', 'Jigsaw / Tô màu', /\b(jigsaw|colou?ring|paint|art puzzle|color by|pixel art|point out)\b/i],
  ['brain', 'Brain / Trick / IQ', /\b(brain|iq|tricky|trick|riddle|dop|think|genius|smart)\b/i],
  ['number', 'Sudoku / số / logic', /\b(sudoku|numbers?|nonogram|kakuro|math|logic|10\b|ten)\b/i],
  ['draw', 'Draw / Connect / Arrow', /\b(draw|connect|arrows?|lines?|flow|dots|snake|pipes?|path)\b/i],
];
window.genreOf = function (title, isPuzzleChart) {
  for (const [k, , re] of window.GENRES) if (re.test(title || '')) return k;
  if (isPuzzleChart || /puzzle/i.test(title || '')) return 'other';
  return null;
};
window.GENRE_NAME = Object.fromEntries(window.GENRES.map(([k, n]) => [k, n]));
window.GENRE_NAME.other = 'Puzzle khác';
