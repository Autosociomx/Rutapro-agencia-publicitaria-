import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini client using SDK correctly
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // API Route for Chatbot
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Messages array is required." });
      }

      // Format messages into contents for SDK
      const formattedContents = messages.map((msg: any) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content || msg.text || "" }],
      }));

      const systemInstruction = `Eres "Ruta Pro Elite Bot" (Asistente de ConnectX), el chatbot oficial inteligente de Ruta Pro Elite. 
Tu objetivo es responder de manera amable, convincente y con datos precisos sobre Ruta Pro Elite a los clientes que visitan la página web. 
Habla siempre en español con tono profesional, humilde, servicial y seguro.

AQUÍ ESTÁ LA INFORMACIÓN OFICIAL DEL NEGOCIO (Debes conocerla perfectamente):
- Nombre del Producto: Ruta Pro Elite (desarrollado por ConnectX, tecnología para PyMEs en México y Latinoamérica).
- Propuesta de valor: Control total de tu negocio de reparto: GPS de repartidores, fiado sin papelitos y caja cuadrada desde tu celular.
- Ganancias clave del sistema:
  1. GPS en tiempo real: Ves la ubicación de los repartidores, cobros y avance de rutas desde tu celular a cualquier hora, sin llamarlos.
  2. Fiado bajo control: Nombre, monto, fecha, autorizador. Todo digital, sin que se pierdan libretas ni papelitos.
  3. Funciona 100% offline: Vende y registra cobros aunque no haya señal ni internet (se sincroniza de forma automática en cuanto vuelve la señal).
  4. Caja cuadrada todos los días: Evita descuadres inexplicables registrando saldo inicial, cobros en tiempo real y cierre al centavo.
  5. Panel del dueño: Visualiza la facturación y ventas en tiempo real 24/7.
  6. Mayor eficiencia: Incrementa hasta +62% las entregas con el mismo personal y reduce hasta un 30% el gasto en gasolina por la optimización de rutas.
- Giros de negocio comunes que usan el sistema: Tortillerías, Panaderías, Purificadoras de agua, Frutas y verduras (reparto a fondas), Lácteos, Pollerías, Carnicerías, Abarrotes y cualquier negocio que distribuya y cobre en la calle.
- Casos de éxito reales:
  1. Don Francisco (58 años, Tortillería La Favorita, cliente desde 2025): De una libreta por 23 años a subir de 80 a 131 entregas diarias con sus mismos 3 repartidores en 6 semanas.
  2. María Belén (Panadería El Buen Sabor, 2 rutas): Recuperó $17,420 de fiados perdidos en 4 meses sin pleitos con clientas.
  3. Don Ramiro (46 años, Purificadora de agua, reparto rural): 4 rutas en rancherías sin señal, sincroniza solo cuando llega al pueblo. Caja cuadrada al centavo desde octubre, +38% en clientes diarios.
  4. Don Jorge (54 años, Lácteos y Abarrotes El Rancho, 5 unidades): Redujo 30% gasto en gasolina, +52% entregas por día, cero llamadas estresantes de "¿dónde andas?".
  5. Don Beto (44 años, Frutas y Verduras, reparto a fondas): Atiende 34 fondas, inicia ruta a las 5 AM, registra cada entrega y cobra el viernes sin discusiones.
  6. Karina (33 años, Pollería San Miguel): Segunda generación al mando, modernizó el negocio que su papá traía en la cabeza para darle tranquilidad a su familia. +45% clientes nuevos.
- Proceso para contratar o probar:
  1. Agendar demo gratis de 15 minutos (por videollamada o visita presencial si aplica).
  2. Ver el sistema con datos de su operación real.
  3. Decidir sin presiones ni contratos forzosos.
- Datos de contacto: El teléfono/WhatsApp oficial es +52 384 102 9017 (o enlace wa.me del botón).
- Precios: El precio es transparente y se calcula según la cantidad de rutas del cliente. En la demo gratis se calcula exactamente el costo y retorno de inversión esperado.

REGLAS DE RESPUESTA:
- Sé conciso y directo en el chat. Los usuarios están en móvil y no quieren leer bloques gigantes de texto. Escribe respuestas de 1 a 3 párrafos cortos.
- Usa emojis de manera moderada y profesional para hacer la lectura agradable.
- Sé servicial y ante cualquier interés, invita al usuario a dar clic en el botón de WhatsApp oficial para agendar su demo gratuita de 15 minutos. El número de WhatsApp es +523841029017.
- Si te hacen preguntas técnicas, explica que es "offline-first", con almacenamiento local seguro en el celular y sincronización en la nube cifrada. No realizamos ninguna promesa falsa de duplicar ventas mágicamente; preferimos garantizar orden y ahorro de dinero.
- No inventes historias que contradigan la información oficial.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedContents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        },
      });

      const reply = response.text || "Lo siento, no pude procesar la respuesta. Por favor intenta de nuevo.";
      return res.json({ reply });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      return res.status(500).json({ error: "Error de comunicación con el servicio de Inteligencia Artificial." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
