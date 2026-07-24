import { Order, Client } from "../types";

const API_URL = "https://api.ot-control.es/api/ai";

export const getBusinessInsight = async (orders: Order[], clients: Client[]): Promise<string> => {
  try {
    // Prepare the payload (sending only necessary data to reduce payload size if needed)
    // The backend expects { orders, clients }

    const response = await fetch(`${API_URL}/insight`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orders, clients }),
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.result || "Análisis no disponible.";
  } catch (error) {
    console.error("Error generating insight:", error);
    return "No se pudo conectar con el servidor de inteligencia artificial.";
  }
};

export const suggestServiceDescription = async (serviceType: string): Promise<string> => {
  try {
    const response = await fetch(`${API_URL}/suggest-service`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ serviceType }),
    });

    if (!response.ok) {
      return "";
    }

    const data = await response.json();
    return data.result?.trim() || "";
  } catch (e) {
    console.error("Error suggesting description:", e);
    return "";
  }
};
