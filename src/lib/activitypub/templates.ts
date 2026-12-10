import { IEvent } from "../../models/Event.js";
import getConfig from "../config.js";
import { escapeHTML } from "../../util/sanitize.js";
const config = getConfig();

export const customQuestionsPromptResponse = ({
  event,
  attendee,
  removalPasswordHash,
}: {
  event: Pick<IEvent, "id" | "name">;
  attendee: { id?: string; name: string };
  removalPasswordHash: string;
}) =>
  `<span class="h-card"><a href="${escapeHTML(attendee.id)}" class="u-url mention">@<span>${escapeHTML(attendee.name)}</span></a></span> The host of ${escapeHTML(event.name)} has a few questions for attendees. You can answer them here: <a href="https://${config.general.domain}/event/${event.id}/answers/${removalPasswordHash}">https://${config.general.domain}/event/${event.id}/answers/${removalPasswordHash}</a>`;

export const successfulRSVPResponse = ({
  event,
  newAttendee,
  fullAttendee,
}: {
  event: IEvent;
  newAttendee: { id?: string; name: string };
  fullAttendee: { _id: string };
}) =>
  `<span class="h-card"><a href="${escapeHTML(newAttendee.id)}" class="u-url mention">@<span>${escapeHTML(newAttendee.name)}</span></a></span> Thanks for RSVPing! You can remove yourself from the RSVP list by clicking <a href="https://${config.general.domain}/oneclickunattendevent/${event.id}/${fullAttendee._id}">here</a>.`;
