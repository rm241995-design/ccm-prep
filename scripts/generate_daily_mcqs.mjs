import fs from 'fs';

const SYLLABUS_ROTATION = [
  "Septic Shock Vasopressors & Corticosteroids (Surviving Sepsis)",
  "ARDS Prone Positioning, PEEP Titration & Driving Pressure",
  "Ventilator Graphics, Auto-PEEP & Patient-Ventilator Asynchrony",
  "Acute Kidney Injury, CRRT Modes & Antimicrobial Dosing",
  "Intracerebral Hemorrhage, SAH & Refractory ICP Management",
  "Acute-on-Chronic Liver Failure, Hepatic Encephalopathy & HRS",
  "Toxicology: TCA, Beta-Blocker, CCB & Toxic Alcohol Overdoses",
  "Cardiogenic Shock, Mechanical Circulatory Support & VA-ECMO",
  "Severe DKA, HHS, Myxedema Coma & Thyroid Storm",
  "Status Epilepticus, Guillain-Barré & Myasthenic Crisis"
];

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) throw new Error("Missing GEMINI_API_KEY secret");

const bankPath = './daily_bank.json';
const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));

const dayIndex = Math.floor(Date.now() / 86400000) % SYLLABUS_ROTATION.length;
const focusTopic = SYLLABUS_ROTATION[dayIndex];

const prompt = `Generate 3 ultra-high-yield INI-SS / NEET-SS Critical Care Medicine clinical vignette MCQs on: "${focusTopic}".
Ground strictly in Irwin & Rippe, Oh's Intensive Care Manual, and current guidelines.
Return ONLY valid JSON matching this exact schema (no markdown fences):
{
  "id": "auto_${Date.now()}",
  "title": "${focusTopic} — Daily Drop (${new Date().toISOString().slice(0,10)})",
  "system": "Daily Automated Drop",
  "tag": "INI-SS High-Yield",
  "source": "Automated Daily Feed",
  "pearls": ["Pearl 1", "Pearl 2"],
  "mcqs": [
    {
      "id": "q_auto_${Date.now()}_1",
      "q": "Clinical vignette stem...",
      "opts": ["Option A", "Option B", "Option C", "Option D"],
      "ans": 0,
      "exp": "Detailed pathophysiological rationale...",
      "wrongExp": ["Why A is right/wrong", "Why B is wrong", "Why C is wrong", "Why D is wrong"],
      "pearl": "One-line high-yield takeaway"
    }
  ]
}`;

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  }
);

const data = await res.json();
const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
const newModule = JSON.parse(rawText);

bank.lastUpdated = new Date().toISOString().slice(0, 10);
bank.topics = [newModule, ...(bank.topics || [])].slice(0, 30);

fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2));
console.log(`Added daily module: ${newModule.title}`);
