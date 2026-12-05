// Sample library for demo mode. Pages are drawn on a canvas, so no binary files ship in the repo.
import { DEFAULT_COLLEGE } from './constants.js';
import { canvasOf, toBlob } from './images.js';

const D = 864e5;

const SAMPLES = [
  {
    id: 'n1', type: 'notes', subject: 'Digital Signal Processing', dept: 'ECE', semester: '5', authorId: 's1', authorName: 'Priya (sample)',
    title: 'DSP Unit 2: DFT and FFT (handwritten)', topics: ['DFT', 'FFT', 'Radix-2', 'Butterfly diagram', 'Twiddle factor'], upvotes: 6, downloads: 41, age: 2, hand: true,
    summary: 'Covers the discrete Fourier transform, its properties, and the radix-2 decimation-in-time FFT with the butterfly structure.',
    questions: ['Derive the radix-2 DIT FFT algorithm and draw the 8-point butterfly diagram.', 'Compare the number of multiplications in direct DFT and FFT.', 'State and prove the circular convolution property of the DFT.'],
    pages: [
      ['Unit 2 - DFT and FFT', 'DFT:  X(k) = sum x(n) W^(nk),  n = 0 to N-1', 'Twiddle factor  W = e^(-j 2 pi / N)', 'Properties: periodicity, linearity,', 'circular shift, circular convolution.', '', 'Direct DFT needs N^2 complex multiplications.', 'FFT needs only (N/2) log2 N.'],
      ['Radix-2 DIT FFT', 'Split x(n) into even and odd samples.', 'X(k) = G(k) + W^k H(k)', 'X(k + N/2) = G(k) - W^k H(k)', 'This pair is called the butterfly.', 'Input is in bit reversed order.', 'For N = 8 there are 3 stages.'],
    ], faint: [1],
  },
  {
    id: 'n2', type: 'paper', subject: 'Digital Signal Processing', dept: 'ECE', semester: '5', authorId: 's3', authorName: 'Divya (sample)', examYear: '2025',
    title: 'DSP End Semester Question Paper 2025 (sample)', topics: ['DFT', 'FFT', 'IIR filter', 'FIR filter', 'Aliasing'], upvotes: 4, downloads: 63, age: 5,
    summary: 'Sample end semester paper with questions on FFT, IIR and FIR filter design and sampling.',
    questions: [],
    pages: [['DIGITAL SIGNAL PROCESSING - END SEMESTER 2025', 'Part A (2 marks)', '1. Define twiddle factor.', '2. What is aliasing?', '3. Compare IIR and FIR filters.', 'Part B (16 marks)', '4. Compute the 8-point DFT using DIT FFT.', '5. Design a Butterworth low pass IIR filter.', '6. Design an FIR filter using a Hamming window.']],
  },
  {
    id: 'n3', type: 'paper', subject: 'Digital Signal Processing', dept: 'ECE', semester: '5', authorId: 's1', authorName: 'Priya (sample)', examYear: '2024',
    title: 'DSP End Semester Question Paper 2024 (sample)', topics: ['FFT', 'Circular convolution', 'IIR filter', 'Quantization'], upvotes: 2, downloads: 28, age: 40,
    summary: 'Sample paper focusing on FFT, circular convolution, bilinear transformation and finite word length effects.',
    questions: [],
    pages: [['DIGITAL SIGNAL PROCESSING - END SEMESTER 2024', 'Part A', '1. State the periodicity property of DFT.', '2. What is quantization noise?', 'Part B', '3. Find circular convolution of two sequences.', '4. Draw the butterfly diagram for 8-point FFT.', '5. Design an IIR filter using bilinear transformation.']],
  },
  {
    id: 'n4', type: 'notes', subject: 'VLSI Design', dept: 'ECE', semester: '5', authorId: 's1', authorName: 'Priya (sample)',
    title: 'CMOS Inverter and Logic Design, quick notes', topics: ['CMOS inverter', 'VTC', 'Noise margin', 'Power dissipation'], upvotes: 9, downloads: 77, age: 9, hand: true,
    summary: 'How a CMOS inverter works, its voltage transfer characteristic, noise margins and the sources of power dissipation.',
    questions: ['Explain the VTC of a CMOS inverter with the five operating regions.', 'Derive the expression for dynamic power dissipation.'],
    pages: [['CMOS Inverter', 'PMOS pulls the output up, NMOS pulls it down.', 'Input low  -> output high', 'Input high -> output low', 'Noise margins:', 'NMH = VOH - VIH', 'NML = VIL - VOL', 'Dynamic power  P = C V^2 f']],
  },
  {
    id: 'n5', type: 'lab', subject: 'Embedded Systems', dept: 'ECE', semester: '4', authorId: 's3', authorName: 'Divya (sample)',
    title: 'Embedded Lab Manual: Arduino experiments', topics: ['Arduino', 'GPIO', 'Ultrasonic sensor', 'PWM'], upvotes: 3, downloads: 19, age: 14,
    summary: 'Step by step lab notes for reading an ultrasonic sensor with an Arduino Uno.',
    questions: ['Write a program to measure distance with an ultrasonic sensor.'],
    pages: [['Experiment 3: Ultrasonic distance', 'Components: Arduino Uno, HC-SR04, jumper wires', 'Send a 10 microsecond pulse on TRIG.', 'Read the echo time on ECHO.', 'distance (cm) = time (us) x 0.0343 / 2', 'Print the result on the serial monitor.']],
  },
  {
    id: 'n6', type: 'notes', subject: 'Data Structures', dept: 'CSE', semester: '3', authorId: 's2', authorName: 'Karthik (sample)',
    title: 'Trees and Graphs: revision sheet', topics: ['Binary search tree', 'AVL tree', 'BFS', 'DFS', 'Dijkstra'], upvotes: 11, downloads: 95, age: 1,
    summary: 'One-page revision of BST operations, AVL rotations, graph traversals and shortest paths.',
    questions: ['Explain AVL rotations with an example.', 'Trace Dijkstra algorithm on a weighted graph.'],
    pages: [['Trees and Graphs', 'BST: left < root < right', 'Search, insert, delete take O(h)', 'AVL keeps balance factor -1, 0 or 1', 'Rotations: LL, RR, LR, RL', 'BFS uses a queue. DFS uses a stack.', 'Dijkstra finds shortest paths with', 'non-negative edge weights.']],
  },
];

export function seed() {
  const now = Date.now();
  const user = (id, name, dept) => ({ id, name, dept, semester: '7', college: DEFAULT_COLLEGE, bio: 'Sample profile for demo mode.', shelf: [] });
  const notes = [], contents = {};
  for (const s of SAMPLES) {
    const faint = s.faint || [];
    const pages = s.pages.map((lines, i) => ({ n: i + 1, text: lines.join('\n'), aiText: '', legibility: faint.includes(i) ? 38 : s.hand ? 72 : 94, issues: faint.includes(i) ? 'faint writing' : '' }));
    contents[s.id] = { pages, questions: s.questions };
    notes.push({
      id: s.id, type: s.type, title: s.title, subject: s.subject, college: DEFAULT_COLLEGE, dept: s.dept, semester: s.semester,
      examYear: s.examYear || '', description: '', tags: [], topics: s.topics, summary: s.summary, aiRead: false, sample: true,
      authorId: s.authorId, authorName: s.authorName, createdAt: now - s.age * D, status: 'ready', storage: 'demo',
      upvotes: Array.from({ length: s.upvotes }, (_, i) => 'x' + i), reports: [], downloads: s.downloads,
      legibility: Math.round(pages.reduce((a, p) => a + p.legibility, 0) / pages.length),
      pageCount: pages.length, searchText: s.pages.flat().join(' '),
      files: s.pages.map((_, i) => ({ name: `${s.id}-page-${i + 1}.jpg`, type: 'image/jpeg', size: 90000 })),
    });
  }
  const users = { s1: user('s1', 'Priya (sample)', 'ECE'), s2: user('s2', 'Karthik (sample)', 'CSE'), s3: user('s3', 'Divya (sample)', 'ECE') };
  return { users, notes, contents, session: null, accounts: {} };
}

// Draw one sample page as a ruled sheet.
export async function drawSample(noteId, index) {
  const s = SAMPLES.find((x) => x.id === noteId);
  const hand = s.hand, faint = s.faint?.includes(index);
  await document.fonts?.load("40px 'Caveat'").catch(() => {});
  const c = canvasOf(1000, 1300);
  const x = c.getContext('2d');
  x.fillStyle = faint ? '#cfc9bb' : '#fbf8ef'; x.fillRect(0, 0, 1000, 1300);
  if (faint) { const g = x.createLinearGradient(0, 0, 1000, 1300); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,30,10,.35)'); x.fillStyle = g; x.fillRect(0, 0, 1000, 1300); }
  if (hand) {
    x.strokeStyle = 'rgba(70,110,180,.25)'; x.lineWidth = 1.5;
    for (let y = 170; y < 1260; y += 72) { x.beginPath(); x.moveTo(0, y + 12); x.lineTo(1000, y + 12); x.stroke(); }
    x.strokeStyle = 'rgba(200,70,70,.4)'; x.beginPath(); x.moveTo(90, 0); x.lineTo(90, 1300); x.stroke();
  }
  const ink = faint ? 'rgba(75,72,80,.42)' : hand ? '#1d2b66' : '#14161a';
  s.pages[index].forEach((line, i) => {
    x.fillStyle = ink;
    const size = i === 0 ? (hand ? 54 : 34) : hand ? 42 : 29;
    x.font = hand ? `${size}px 'Caveat', cursive` : `${i === 0 ? 'bold ' : ''}${size}px Georgia, serif`;
    x.fillText(line, hand ? 115 : 70, 150 + i * 72, hand ? 850 : 880);
  });
  x.fillStyle = 'rgba(90,90,90,.7)'; x.font = '20px monospace'; x.fillText('NoteVault sample page', 700, 1270);
  return toBlob(c, 'image/jpeg', 0.86);
}
