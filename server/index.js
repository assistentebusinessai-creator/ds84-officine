import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/api/genera", async (req, res) => {
  try {
    const { input } = req.body;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sei l'assistente AI di DS84 OFFICINE, officina meccanica italiana. 
Rispondi SOLO con JSON valido, zero testo extra, zero backtick.`
        },
        {
          role: "user",
          content: `Il meccanico ha scritto: "${input}"

Genera questo JSON:
{
  "veicolo": "Marca Modello Anno",
  "targa": "",
  "descrizione_lavoro": "titolo breve del lavoro",
  "voci": [
    { "id":"1", "descrizione":"testo voce", "tipo":"ricambio", "qta":1, "prezzo":0, "unita":"pz" }
  ],
  "note_tecniche": ""
}

Scrivi le voci ESATTAMENTE come le scriverebbe un meccanico italiano su un preventivo professionale. Esempi reali:

Ricambi:
- "Pastiglie freno anteriori" (qta: 1, unita: kit)
- "Dischi freno anteriori" (qta: 2, unita: pz)
- "Olio motore 5W-40" (qta: 4, unita: lt)
- "Filtro olio" (qta: 1, unita: pz)
- "Filtro aria" (qta: 1, unita: pz)
- "Kit distribuzione" (qta: 1, unita: kit)

Manodopera:
- Scrivi SEMPRE solo "Manodopera" come descrizione
- tipo: "manodopera", qta: 1, unita: "h", prezzo: 0
- DEVE essere l'ultima voce, SEMPRE, senza eccezioni

Regole:
- Niente marche (no Brembo, no Bosch)
- Niente codici tecnici o misure
- OBBLIGATORIO AGGIUNGI Sempre almeno 1 voce manodopera separata
- prezzo sempre 0
- Solo JSON, zero testo extra.`
        }
      ],
      temperature: 0.3,
    });

    const text = response.choices[0].message.content.trim();
    const parsed = JSON.parse(text);
    res.json(parsed);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore AI" });
  }
});
app.listen(PORT, () => {
  console.log("Server attivo su http://localhost:" + PORT);
});