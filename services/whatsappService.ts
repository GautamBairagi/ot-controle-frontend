
import { Order, Client } from "../types";

export const generateWhatsAppLink = (order: Order, client: Client, template: string): string => {
  const phone = client.phone.replace(/\s+/g, '').replace('+', '');
  
  // Reemplazar etiquetas
  let message = template
    .replace(/{{nombre}}/g, client.name)
    .replace(/{{orden}}/g, order.orderNumber)
    .replace(/{{estado}}/g, order.status.toUpperCase())
    .replace(/{{servicio}}/g, order.serviceType)
    .replace(/{{precio}}/g, `${order.price} €`)
    .replace(/{{saldo}}/g, `${order.price - order.totalPaid} €`);

  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${phone}?text=${encodedMessage}`;
};

export const DEFAULT_WA_TEMPLATE = `Hola {{nombre}}, te informamos que tu orden de servicio #{{orden}} para "{{servicio}}" ha cambiado al estado: *{{estado}}*. 
Saldo pendiente: {{saldo}}.
Gracias por tu confianza.`;
