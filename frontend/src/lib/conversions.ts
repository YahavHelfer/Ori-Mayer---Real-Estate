type Conversion = 'inquiry_accepted' | 'whatsapp_click' | 'phone_click';

export function emitConversion(type: Conversion, propertyId?: string | null) {
  const detail = propertyId ? { type, propertyId } : { type };
  window.dispatchEvent(new CustomEvent('ori:conversion', { detail }));
}
