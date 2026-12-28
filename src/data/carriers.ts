import type { CarrierDefinition } from "../types.js";
import {
  isValidFedex12,
  isValidS10,
  isValidUps,
  isValidUspsImpb,
  normalizeTrackingNumber,
} from "../utils/checksums.js";

function s10(country: string): (trackingNumber: string) => boolean {
  return (trackingNumber: string): boolean => {
    const normalized = normalizeTrackingNumber(trackingNumber);
    return normalized.endsWith(country) && isValidS10(normalized);
  };
}

export const CARRIERS: CarrierDefinition[] = [
  {
    code: "an_post",
    name: "An Post",
    countries: ["IE"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}IE\b/i, /\b[A-Z]{2}\d{9}\b/i],
    trackingUrlTemplate: "https://www.anpost.com/Post-Parcels/Track/History?item={trackingNumber}",
    senderDomains: ["anpost.com", "anpost.ie"],
    keywords: ["an post", "anpost", "post.ie"],
    urlHosts: ["anpost.com", "anpost.ie"],
    validate: s10("IE"),
  },
  {
    code: "dpd_ie",
    name: "DPD Ireland",
    countries: ["IE"],
    regions: ["europe"],
    patterns: [/\b\d{14}\b/, /\b\d{10,15}\b/],
    trackingUrlTemplate: "https://www.dpd.ie/tracking?consignmentNumber={trackingNumber}",
    senderDomains: ["dpd.ie"],
    keywords: ["dpd ireland", "dpd.ie"],
    urlHosts: ["dpd.ie"],
  },
  {
    code: "dpd_eu",
    name: "DPD EU",
    countries: ["EU", "DE", "NL", "FR", "GB", "IE"],
    regions: ["europe"],
    patterns: [/\b\d{14}\b/, /\b\d{10,15}\b/],
    trackingUrlTemplate: "https://tracking.dpd.de/status/en_US/parcel/{trackingNumber}",
    senderDomains: ["dpd.com", "dpd.de", "dpdgroup.com", "dpdlocal.co.uk"],
    keywords: ["dpd", "dpdgroup"],
    urlHosts: ["dpd.com", "dpd.de", "dpdgroup.com", "tracking.dpd.de"],
  },
  {
    code: "gls",
    name: "GLS",
    countries: ["EU"],
    regions: ["europe"],
    patterns: [/\b\d{11,14}\b/, /\b[A-Z0-9]{8,12}\b/],
    trackingUrlTemplate: "https://gls-group.eu/EU/en/parcel-tracking?match={trackingNumber}",
    senderDomains: ["gls-group.eu", "gls-ireland.com", "gls-spain.es", "gls-italy.com"],
    keywords: ["gls", "general logistics systems"],
    urlHosts: ["gls-group.eu", "gls-group.com"],
  },
  {
    code: "fastway_ie",
    name: "Fastway Ireland",
    countries: ["IE"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{8,12}\b/i, /\b\d{12}\b/],
    trackingUrlTemplate: "https://www.fastway.ie/courier-services/track-your-parcel/?l={trackingNumber}",
    senderDomains: ["fastway.ie"],
    keywords: ["fastway"],
    urlHosts: ["fastway.ie"],
  },
  {
    code: "royal_mail",
    name: "Royal Mail",
    countries: ["GB"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}GB\b/i],
    trackingUrlTemplate: "https://www.royalmail.com/track-your-item#/tracking-results/{trackingNumber}",
    senderDomains: ["royalmail.com"],
    keywords: ["royal mail", "royalmail"],
    urlHosts: ["royalmail.com"],
    validate: s10("GB"),
  },
  {
    code: "evri",
    name: "Evri",
    countries: ["GB"],
    regions: ["europe"],
    patterns: [/\bH\d{2}[A-Z0-9]{12,16}\b/i, /\b\d{16}\b/],
    trackingUrlTemplate: "https://www.evri.com/track/parcel/{trackingNumber}",
    senderDomains: ["evri.com", "hermesworld.com", "myhermes.co.uk"],
    keywords: ["evri", "hermes"],
    urlHosts: ["evri.com", "hermesworld.com"],
  },
  {
    code: "ctt",
    name: "CTT",
    countries: ["PT"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}PT\b/i, /\b[A-Z]{2}\d{9}\b/i],
    trackingUrlTemplate:
      "https://www.ctt.pt/feapl_2/app/open/objectSearch/objectSearch.jspx?objects={trackingNumber}",
    senderDomains: ["ctt.pt"],
    keywords: ["ctt", "correios de portugal"],
    urlHosts: ["ctt.pt"],
    validate: s10("PT"),
  },
  {
    code: "correos_es",
    name: "Correos",
    countries: ["ES"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}ES\b/i, /\bP[A-Z0-9]{15,22}\b/i],
    trackingUrlTemplate:
      "https://www.correos.es/es/es/herramientas/localizador/envios/detalle?tracking-number={trackingNumber}",
    senderDomains: ["correos.es"],
    keywords: ["correos", "correos.es"],
    urlHosts: ["correos.es"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("ES")) {
        return isValidS10(normalized);
      }
      return /^P[A-Z0-9]{15,22}$/.test(normalized);
    },
  },
  {
    code: "la_poste",
    name: "La Poste / Colissimo",
    countries: ["FR"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}FR\b/i, /\b\d[A-Z]\d{11}\b/i, /\b[A-Z0-9]{13,15}\b/],
    trackingUrlTemplate: "https://www.laposte.fr/outils/suivre-vos-envois?code={trackingNumber}",
    senderDomains: ["laposte.fr", "colissimo.fr", "laposte.net"],
    keywords: ["la poste", "colissimo", "laposte"],
    urlHosts: ["laposte.fr", "colissimo.fr"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("FR") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^[A-Z0-9]{11,15}$/.test(normalized);
    },
  },
  {
    code: "postnl",
    name: "PostNL",
    countries: ["NL"],
    regions: ["europe"],
    patterns: [/\b3S[A-Z0-9]{11,15}\b/i, /\b[A-Z]{2}\d{9}NL\b/i],
    trackingUrlTemplate: "https://jouw.postnl.nl/track-and-trace/{trackingNumber}",
    senderDomains: ["postnl.nl", "postnl.post"],
    keywords: ["postnl", "post nl"],
    urlHosts: ["postnl.nl", "jouw.postnl.nl"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("NL") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^3S[A-Z0-9]{11,15}$/.test(normalized);
    },
  },
  {
    code: "bpost",
    name: "bpost",
    countries: ["BE"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}BE\b/i, /\b\d{24}\b/],
    trackingUrlTemplate: "https://track.bpost.cloud/btr/web/#/search?itemCode={trackingNumber}",
    senderDomains: ["bpost.be", "bpost.cloud"],
    keywords: ["bpost"],
    urlHosts: ["bpost.be", "bpost.cloud"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("BE")) {
        return isValidS10(normalized);
      }
      return /^\d{24}$/.test(normalized);
    },
  },
  {
    code: "dhl_paket",
    name: "Deutsche Post / DHL Paket",
    countries: ["DE"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}DE\b/i, /\b00\d{18}\b/, /\bJJD\d{18}\b/i, /\b\d{12}\b/],
    trackingUrlTemplate:
      "https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode={trackingNumber}",
    senderDomains: ["dhl.de", "deutschepost.de"],
    keywords: ["dhl paket", "deutsche post", "dhl.de"],
    urlHosts: ["dhl.de", "deutschepost.de"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("DE") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^(00\d{18}|JJD\d{18}|\d{12}|\d{20})$/.test(normalized);
    },
  },
  {
    code: "poste_italiane",
    name: "Poste Italiane",
    countries: ["IT"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}IT\b/i, /\b\d[A-Z0-9]{11,13}\b/i],
    trackingUrlTemplate: "https://www.poste.it/cerca/index.html#/risultati-spedizioni/{trackingNumber}",
    senderDomains: ["poste.it"],
    keywords: ["poste italiane", "poste.it"],
    urlHosts: ["poste.it"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("IT") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^[A-Z0-9]{11,13}$/.test(normalized);
    },
  },
  {
    code: "inpost_pl",
    name: "InPost",
    countries: ["PL"],
    regions: ["europe"],
    patterns: [/\b\d{24}\b/],
    trackingUrlTemplate: "https://inpost.pl/sledzenie-przesylek?number={trackingNumber}",
    senderDomains: ["inpost.pl", "paczkomaty.pl"],
    keywords: ["inpost", "paczkomat"],
    urlHosts: ["inpost.pl"],
  },
  {
    code: "poczta_polska",
    name: "Poczta Polska",
    countries: ["PL"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}PL\b/i],
    trackingUrlTemplate: "https://emonitoring.poczta-polska.pl/?numer={trackingNumber}",
    senderDomains: ["poczta-polska.pl"],
    keywords: ["poczta polska"],
    urlHosts: ["poczta-polska.pl", "emonitoring.poczta-polska.pl"],
    validate: s10("PL"),
  },
  {
    code: "postnord",
    name: "PostNord",
    countries: ["SE", "DK", "NO"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}(SE|DK|NO)\b/i, /\b\d{20}\b/],
    trackingUrlTemplate:
      "https://www.postnord.se/vara-verktyg/spara-brev-paket-och-pall?shipmentId={trackingNumber}",
    senderDomains: ["postnord.se", "postnord.dk", "postnord.no", "postnord.com"],
    keywords: ["postnord"],
    urlHosts: ["postnord.se", "postnord.dk", "postnord.no", "postnord.com"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (/[A-Z]{2}\d{9}(SE|DK|NO)$/.test(normalized)) {
        return isValidS10(normalized);
      }
      return /^\d{20}$/.test(normalized);
    },
  },
  {
    code: "swiss_post",
    name: "Swiss Post",
    countries: ["CH"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}CH\b/i, /\b99\.\d{2}\.\d{6}\.\d{8}\b/],
    trackingUrlTemplate: "https://www.post.ch/swisspost-tracking?formattedParcelCodes={trackingNumber}",
    senderDomains: ["post.ch"],
    keywords: ["swiss post", "die post", "la poste suisse", "post.ch"],
    urlHosts: ["post.ch"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("CH") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^99\d{16}$/.test(normalized.replace(/\./g, ""));
    },
  },
  {
    code: "austrian_post",
    name: "Austrian Post",
    countries: ["AT"],
    regions: ["europe"],
    patterns: [/\b[A-Z]{2}\d{9}AT\b/i, /\b\d{22}\b/],
    trackingUrlTemplate: "https://www.post.at/sv/sendungssuche?snr={trackingNumber}",
    senderDomains: ["post.at"],
    keywords: ["austrian post", "österreichische post", "post.at"],
    urlHosts: ["post.at"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("AT") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^\d{22}$/.test(normalized);
    },
  },
  {
    code: "correios_br",
    name: "Correios",
    countries: ["BR"],
    regions: ["south_america"],
    patterns: [/\b[A-Z]{2}\d{9}BR\b/i],
    trackingUrlTemplate: "https://rastreamento.correios.com.br/app/index.php?objeto={trackingNumber}",
    senderDomains: ["correios.com.br"],
    keywords: ["correios", "correios.com.br", "código de rastreio", "codigo de rastreio"],
    urlHosts: ["correios.com.br", "rastreamento.correios.com.br"],
    validate: s10("BR"),
  },
  {
    code: "jadlog",
    name: "Jadlog",
    countries: ["BR"],
    regions: ["south_america"],
    patterns: [/\b\d{14}\b/, /\b\d{9,14}\b/],
    trackingUrlTemplate: "https://www.jadlog.com.br/siteInstitucional/tracking.jad?cte={trackingNumber}",
    senderDomains: ["jadlog.com.br"],
    keywords: ["jadlog"],
    urlHosts: ["jadlog.com.br"],
  },
  {
    code: "loggi",
    name: "Loggi",
    countries: ["BR"],
    regions: ["south_america"],
    patterns: [/\b[A-Z0-9]{8,20}\b/i],
    trackingUrlTemplate: "https://www.loggi.com/rastreador/{trackingNumber}",
    senderDomains: ["loggi.com"],
    keywords: ["loggi"],
    urlHosts: ["loggi.com"],
  },
  {
    code: "mercado_envios",
    name: "Mercado Envios",
    countries: ["BR", "AR", "MX", "CL", "CO", "UY"],
    regions: ["south_america"],
    patterns: [/\bME[A-Z0-9]{8,16}\b/i, /\b\d{11,16}\b/],
    trackingUrlTemplate: "https://www.mercadolivre.com.br/shipping/tracking/{trackingNumber}",
    senderDomains: ["mercadolivre.com", "mercadolivre.com.br", "mercadolibre.com", "mercadoenvios.com"],
    keywords: ["mercado envios", "mercadoenvios", "mercado livre", "mercado libre"],
    urlHosts: ["mercadolivre.com.br", "mercadolibre.com", "mercadoenvios.com"],
  },
  {
    code: "correo_argentino",
    name: "Correo Argentino",
    countries: ["AR"],
    regions: ["south_america"],
    patterns: [/\b[A-Z]{2}\d{9}AR\b/i],
    trackingUrlTemplate: "https://www.correoargentino.com.ar/formularios/e-commerce?id={trackingNumber}",
    senderDomains: ["correoargentino.com.ar"],
    keywords: ["correo argentino"],
    urlHosts: ["correoargentino.com.ar"],
    validate: s10("AR"),
  },
  {
    code: "andreani",
    name: "Andreani",
    countries: ["AR"],
    regions: ["south_america"],
    patterns: [/\b\d{10,18}\b/, /\b[A-Z0-9]{10,18}\b/i],
    trackingUrlTemplate: "https://www.andreani.com/envio/{trackingNumber}",
    senderDomains: ["andreani.com"],
    keywords: ["andreani"],
    urlHosts: ["andreani.com"],
  },
  {
    code: "chilexpress",
    name: "Chilexpress",
    countries: ["CL"],
    regions: ["south_america"],
    patterns: [/\b\d{10,12}\b/],
    trackingUrlTemplate:
      "https://www.chilexpress.cl/Views/ChilexpressCL/Resultado-busqueda.aspx?DATA={trackingNumber}",
    senderDomains: ["chilexpress.cl"],
    keywords: ["chilexpress"],
    urlHosts: ["chilexpress.cl"],
  },
  {
    code: "correos_chile",
    name: "CorreosChile",
    countries: ["CL"],
    regions: ["south_america"],
    patterns: [/\b[A-Z]{2}\d{9}CL\b/i, /\b\d{12,13}\b/],
    trackingUrlTemplate: "https://www.correos.cl/web/guest/seguimiento-en-linea?codigos={trackingNumber}",
    senderDomains: ["correos.cl"],
    keywords: ["correoschile", "correos de chile", "correos.cl"],
    urlHosts: ["correos.cl"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("CL") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^\d{12,13}$/.test(normalized);
    },
  },
  {
    code: "servientrega",
    name: "Servientrega",
    countries: ["CO"],
    regions: ["south_america"],
    patterns: [/\b\d{10,12}\b/],
    trackingUrlTemplate: "https://www.servientrega.com/wps/portal/rastreo-envio?guia={trackingNumber}",
    senderDomains: ["servientrega.com"],
    keywords: ["servientrega"],
    urlHosts: ["servientrega.com"],
  },
  {
    code: "472",
    name: "4-72",
    countries: ["CO"],
    regions: ["south_america"],
    patterns: [/\b[A-Z]{2}\d{9}CO\b/i, /\b\d{10,14}\b/],
    trackingUrlTemplate: "https://www.4-72.com.co/rastreo?guia={trackingNumber}",
    senderDomains: ["4-72.com.co"],
    keywords: ["4-72", "472", "servicios postales nacionales"],
    urlHosts: ["4-72.com.co"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("CO") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^\d{10,14}$/.test(normalized);
    },
  },
  {
    code: "serpost",
    name: "Serpost",
    countries: ["PE"],
    regions: ["south_america"],
    patterns: [/\b[A-Z]{2}\d{9}PE\b/i],
    trackingUrlTemplate: "https://www.serpost.com.pe/Cliente/SeguimientoLinea",
    senderDomains: ["serpost.com.pe"],
    keywords: ["serpost"],
    urlHosts: ["serpost.com.pe"],
    validate: s10("PE"),
  },
  {
    code: "correo_uruguayo",
    name: "Correo Uruguayo",
    countries: ["UY"],
    regions: ["south_america"],
    patterns: [/\b[A-Z]{2}\d{9}UY\b/i],
    trackingUrlTemplate: "https://www.correo.com.uy/seguimiento?codigo={trackingNumber}",
    senderDomains: ["correo.com.uy"],
    keywords: ["correo uruguayo"],
    urlHosts: ["correo.com.uy"],
    validate: s10("UY"),
  },
  {
    code: "dhl_express",
    name: "DHL Express",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\b\d{10}\b/, /\bJD\d{18}\b/i, /\b\d{11}\b/],
    trackingUrlTemplate: "https://www.dhl.com/global-en/home/tracking.html?tracking-id={trackingNumber}",
    senderDomains: ["dhl.com", "dhl.ie", "dhl.com.br"],
    keywords: ["dhl express", "dhl"],
    urlHosts: ["dhl.com", "dhl.ie"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      return /^(\d{10,11}|JD\d{18})$/.test(normalized);
    },
  },
  {
    code: "ups",
    name: "UPS",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\b1Z[0-9A-Z]{16}\b/i],
    trackingUrlTemplate: "https://www.ups.com/track?tracknum={trackingNumber}",
    senderDomains: ["ups.com"],
    keywords: ["ups", "united parcel"],
    urlHosts: ["ups.com"],
    validate: isValidUps,
  },
  {
    code: "fedex",
    name: "FedEx",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\b\d{12}\b/, /\b\d{15}\b/, /\b\d{20}\b/, /\b\d{22}\b/],
    trackingUrlTemplate: "https://www.fedex.com/fedextrack/?trknbr={trackingNumber}",
    senderDomains: ["fedex.com"],
    keywords: ["fedex", "federal express"],
    urlHosts: ["fedex.com"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (/^\d{12}$/.test(normalized)) {
        return isValidFedex12(normalized);
      }
      return /^\d{15}$|^\d{20}$|^\d{22}$/.test(normalized);
    },
  },
  {
    code: "tnt",
    name: "TNT",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\b\d{9}\b/, /\bGE\d{9}[A-Z]{2}\b/i],
    trackingUrlTemplate: "https://www.tnt.com/express/en_us/site/tracking.html?searchType=con&cons={trackingNumber}",
    senderDomains: ["tnt.com"],
    keywords: ["tnt"],
    urlHosts: ["tnt.com"],
  },
  {
    code: "usps",
    name: "USPS",
    countries: ["US"],
    regions: ["global"],
    patterns: [/\b[A-Z]{2}\d{9}US\b/i, /\b9[1-5]\d{18,20}\b/],
    trackingUrlTemplate: "https://tools.usps.com/go/TrackConfirmAction?tLabels={trackingNumber}",
    senderDomains: ["usps.com"],
    keywords: ["usps", "united states postal"],
    urlHosts: ["usps.com"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("US") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return isValidUspsImpb(normalized);
    },
  },
  {
    code: "cainiao",
    name: "Cainiao / AliExpress Standard",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\bLP\d{14}\b/i, /\bCN[A-Z0-9]{10,20}\b/i, /\b[A-Z]{2}\d{9}CN\b/i],
    trackingUrlTemplate: "https://global.cainiao.com/detail.htm?mailNoList={trackingNumber}",
    senderDomains: ["cainiao.com", "aliexpress.com"],
    keywords: ["cainiao", "aliexpress standard", "aliexpress"],
    urlHosts: ["cainiao.com", "global.cainiao.com"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("CN") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^(LP\d{14}|CN[A-Z0-9]{10,20})$/.test(normalized);
    },
  },
  {
    code: "fourpx",
    name: "4PX",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\b4PX[A-Z0-9]{8,20}\b/i, /\b[A-Z]{2}\d{9}CN\b/i],
    trackingUrlTemplate: "https://track.4px.com/#/result/0/{trackingNumber}",
    senderDomains: ["4px.com"],
    keywords: ["4px"],
    urlHosts: ["4px.com", "track.4px.com"],
  },
  {
    code: "yanwen",
    name: "Yanwen",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\bYW[A-Z0-9]{8,18}\b/i, /\bU[A-Z]\d{9}YP\b/i, /\b[A-Z]{2}\d{9}CN\b/i],
    trackingUrlTemplate: "https://www.yw56.com.cn/english/",
    senderDomains: ["yw56.com.cn", "yanwen.com"],
    keywords: ["yanwen"],
    urlHosts: ["yw56.com.cn", "yanwen.com"],
  },
  {
    code: "yunexpress",
    name: "YunExpress",
    countries: ["GLOBAL"],
    regions: ["global"],
    patterns: [/\bYT\d{16}\b/i, /\b[A-Z]{2}\d{9}CN\b/i],
    trackingUrlTemplate: "https://www.yuntrack.com/parcelTracking?id={trackingNumber}",
    senderDomains: ["yunexpress.com", "yuntrack.com"],
    keywords: ["yunexpress", "yun track", "yuntrack"],
    urlHosts: ["yunexpress.com", "yuntrack.com"],
    validate: (trackingNumber: string): boolean => {
      const normalized = normalizeTrackingNumber(trackingNumber);
      if (normalized.endsWith("CN") && normalized.length === 13) {
        return isValidS10(normalized);
      }
      return /^YT\d{16}$/.test(normalized);
    },
  },
];

const CARRIER_BY_CODE = new Map(CARRIERS.map((carrier) => [carrier.code, carrier]));

export function getCarrierByCode(code: string): CarrierDefinition | undefined {
  return CARRIER_BY_CODE.get(code);
}

export function listCarriers(): CarrierDefinition[] {
  return CARRIERS;
}

export function buildOfficialUrl(carrierCode: string, trackingNumber: string): string {
  const carrier = getCarrierByCode(carrierCode);
  const normalized = normalizeTrackingNumber(trackingNumber);
  if (!carrier) {
    return `https://t.17track.net/en#nums=${encodeURIComponent(normalized)}`;
  }
  return carrier.trackingUrlTemplate.replace("{trackingNumber}", encodeURIComponent(normalized));
}

export function serializeCarrier(carrier: CarrierDefinition): {
  code: string;
  name: string;
  countries: string[];
  regions: CarrierDefinition["regions"];
  tracking_url_template: string;
  sender_domains: string[];
} {
  return {
    code: carrier.code,
    name: carrier.name,
    countries: carrier.countries,
    regions: carrier.regions,
    tracking_url_template: carrier.trackingUrlTemplate,
    sender_domains: carrier.senderDomains,
  };
}
