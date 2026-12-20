// backend/services/crmService.js
const axios = require('axios');
const xml2js = require('xml2js');
const { photoGroup, resolveListings, serialOf } = require('./listingIdentity');

const CRM_XML_URL = process.env.CRM_XML_URL;

const ensureArray = (item) => {
    if (!item) return [];
    if (Array.isArray(item)) return item;
    return [item];
};

// פונקציות עזר להמרות
const safeParseFloat = (val) => {
    if (val === null || val === undefined || val === '') return null;
    const num = parseFloat(String(val));
    return isNaN(num) ? null : num;
};

const safeParseInt = (val) => {
    if (val === null || val === undefined || val === '') return null;
    const num = parseInt(String(val), 10);
    return isNaN(num) ? null : num;
};

// 👇 --- תיקון כאן --- 👇
const parseStringToBoolean = (str) => {
    // אם הערך ריק, החזר null כדי שה-frontend ידע להציג "-"
    if (str === null || str === undefined || str === '') return null; 
    return String(str).toLowerCase() === 'true' || String(str) === '1';
};

// 👇 --- ותיקון כאן --- 👇
const parseYesNoToBoolean = (textValue) => {
    // אם הערך ריק, החזר null
    if (textValue === null || textValue === undefined || textValue === '') return null;
    const lowerText = String(textValue).toLowerCase();
    return lowerText === 'כן' || lowerText === 'יש';
};

// הפונקציה מקבלת את אובייקט הנכס מה-XML, את כל מערך התמונות, ואת פרטי המשרד והסוכן
const mapNewXmlPropertyToModel = (xmlProperty, identity, picturesById, officeProfileData, agentProfileData) => {
    if (!xmlProperty) return null;
 
    const group = photoGroup(xmlProperty.mainaction, serialOf(xmlProperty.serial));
    const images = picturesById.get(group) || [];

    const isSoldOrRented = parseStringToBoolean(xmlProperty.gishaYN);
 
    const isPropertyAccessible = false;
 
    const baseTransactionAction = String(xmlProperty.mainaction || '').trim();
    let displayTransactionType = baseTransactionAction;
 
    if (baseTransactionAction === 'למכירה') {
      displayTransactionType = 'מכירה';
    } else if (baseTransactionAction === 'להשכרה') {
      displayTransactionType = 'השכרה';
    }

    const city = xmlProperty.city || '';
    const street = xmlProperty.street || '';
    let fullAddress = `${street}, ${city}`.replace(/ ,|,$/g, '').replace(/^, /g, '').trim();
    if (fullAddress === ',' || fullAddress === '') fullAddress = city;
 
    return {
      ...identity,
      transactionType: displayTransactionType,
      propertyType: xmlProperty.objecttype || null,
      city: city,
      neighborhood: xmlProperty.shcuna || null,
      street: street,
      houseNumber: null,
      fullAddress: fullAddress,
      price: safeParseFloat(xmlProperty.priceshekel),
      currency: 'ש"ח',
      rooms: safeParseFloat(xmlProperty.room),
      floor: safeParseInt(xmlProperty.floor),
      totalFloors: safeParseInt(xmlProperty.floors),
      area: safeParseFloat(xmlProperty.builtsqmr),
      
      hasBalcony: parseStringToBoolean(xmlProperty.mirpesetShemeshYN),
      hasParking: parseYesNoToBoolean(xmlProperty.park),
      hasElevator: parseYesNoToBoolean(String(xmlProperty.lift).split('/')[0]),
      numberOfElevators: String(xmlProperty.lift).includes('/') ? safeParseInt(String(xmlProperty.lift).split('/')[1]) : (parseYesNoToBoolean(xmlProperty.lift) ? 1: 0),
      hasAirConditioning: parseYesNoToBoolean(String(xmlProperty.a_c).split('/')[0]),
      airConditioningType: String(xmlProperty.a_c).includes('/') ? String(xmlProperty.a_c).split('/')[1] : null,
      hasStorage: parseStringToBoolean(xmlProperty.machsanYN),
      hasSecureRoom: parseStringToBoolean(xmlProperty.mamadYN),
      
      isAccessible: isPropertyAccessible,
      isRenovated: parseStringToBoolean(xmlProperty.meshupatsYN),
      hasBars: parseStringToBoolean(xmlProperty.soragimYN),
 
      description: xmlProperty.comments2 || '',
      images: images,
      agentName: xmlProperty.agent || (agentProfileData ? agentProfileData.agent : null),
      agentPhone: agentProfileData ? agentProfileData.agentTel1 : null,
      isSoldOrRented: isSoldOrRented,
      
      evacuationDate: xmlProperty.removal || null,
      directions: xmlProperty.direct || null,
      boiler: xmlProperty.boiler || null,
      
      officeDetails: officeProfileData ? { tel1: officeProfileData.tel1 ?? null } : null
    };
  };
  
  async function fetchAndProcessProperties() {
    if (!CRM_XML_URL) throw new Error('CRM feed is not configured');
    let response;
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            response = await axios.get(CRM_XML_URL, {
                responseType: 'text',
                timeout: 5000,
                maxContentLength: 15 * 1024 * 1024,
            });
            break;
        } catch (error) {
            if (attempt === 1 || (error.response && error.response.status < 500)) {
                throw new Error('CRM feed request failed');
            }
            await new Promise(resolve => setTimeout(resolve, 300));
        }
    }
    const parsed = await new xml2js.Parser({ explicitArray: false, trim: true }).parseStringPromise(response.data);
    const dataset = parsed?.NewDataSet;
    const listings = ensureArray(dataset?.Properties);
    if (!dataset || !listings.length || listings.some(property => !property || typeof property !== 'object')) {
        throw new Error('Invalid CRM catalog');
    }
    const pictures = new Map();
    for (const picture of ensureArray(dataset.pictures)) {
        const group = photoGroup(picture?.mainaction, serialOf(picture?.picserial));
        if (!group || typeof picture?.picurl !== 'string') continue;
        if (!pictures.has(group)) pictures.set(group, []);
        pictures.get(group).push(picture.picurl);
    }
    const identities = resolveListings(listings);
    return listings.map((property, index) =>
        mapNewXmlPropertyToModel(property, identities[index], pictures, dataset.officeProfile, dataset.officeAgentsProfile));
}

module.exports = { fetchAndProcessProperties };
