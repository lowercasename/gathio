import moment from "moment-timezone";
import icalGenerator from "ical-generator";
import i18next from "i18next";
import handlebars from "handlebars";
import Log from "./models/Log.js";
import { getConfig } from "./lib/config.js";

const config = getConfig();
const domain = config.general.domain;
const siteName = config.general.site_name;

// LOGGING
export async function addToLog(
  process: string,
  status: string,
  message: string,
) {
  const logEntry = {
    status,
    process,
    message,
    timestamp: new Date(),
  };

  try {
    await new Log(logEntry).save();
  } catch (err) {
    console.log("Error saving log entry!", err);
  }
}

// Minimal event shape for iCal export (works with both documents and lean objects)
export interface ICalEvent {
  id: string;
  name: string;
  description: string;
  location: string;
  start: Date;
  end: Date;
  timezone: string;
  hostName?: string;
  creatorEmail?: string;
}

export function exportIcal(
  events: ICalEvent | ICalEvent[],
  calendarName?: string,
) {
  // Ical -> ICal
  // Create a new icalGenerator... generator
  const cal = icalGenerator({
    name: calendarName || siteName,
    timezone: "UTC",
  });

  const eventArray = Array.isArray(events) ? events : [events];
  eventArray.forEach((event) => {
    cal.createEvent({
      start: moment.tz(event.start, event.timezone),
      end: moment.tz(event.end, event.timezone),
      timezone: event.timezone,
      summary: event.name,
      uid: "@" + event.id + "@" + domain,
      description: event.description,
      organizer: {
        name: event.hostName || "Anonymous",
        email: event.creatorEmail || "anonymous@anonymous.com",
      },
      location: event.location,
      url: "https://" + domain + "/" + event.id,
    });
  });

  return cal.toString();
}

interface I18nHelpers {
  t: (key: string) => string;
  th: (key: string) => handlebars.SafeString;
  tn: (key: string) => string;
}

const translationTemplates = new Map<string, HandlebarsTemplateDelegate>();

// Translations may reference template values ("Hosted by {{eventData.hostName}}").
// i18next must not substitute them: it would insert user content unescaped, and
// that content would then be compiled as Handlebars source. Instead the
// translation itself (trusted, from the locale files) is compiled as a template
// and Handlebars fills in the values.
function renderTranslation(
  key: string,
  context: unknown,
  escapeValues: boolean,
): string {
  const count = (context as { count?: unknown } | null)?.count;
  const translation = i18next.t(key, {
    ...(typeof count === "number" ? { count } : {}),
    skipInterpolation: true,
  });
  const cacheKey = `${escapeValues}:${translation}`;
  let template = translationTemplates.get(cacheKey);
  if (!template) {
    template = handlebars.compile(translation, { noEscape: !escapeValues });
    translationTemplates.set(cacheKey, template);
  }
  return template(context);
}

export function getI18nHelpers(): I18nHelpers {
  return {
    // Plain-text translation. Use as {{t "key"}} so Handlebars escapes the
    // whole result; never with triple braces.
    t: function (key: string) {
      return renderTranslation(key, this, false);
    },
    // Translation whose locale string contains HTML. The markup from the
    // locale file is kept and interpolated values are escaped.
    th: function (key: string) {
      return new handlebars.SafeString(renderTranslation(key, this, true));
    },
    tn: function (key: string) {
      return renderTranslation(key, this, false);
    },
  };
}
