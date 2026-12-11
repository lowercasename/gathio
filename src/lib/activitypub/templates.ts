import { IEvent } from "../../models/Event.js";
import getConfig from "../config.js";
import { escapeHTML } from "../../util/sanitize.js";
const config = getConfig();

// The "@name" link that opens a message addressed to a fediverse actor. Both
// values come from remote servers, so they are escaped here, in one place.
export const mentionHTML = (actorId: unknown, name: unknown) =>
  `<span class="h-card"><a href="${escapeHTML(actorId)}" class="u-url mention">@<span>${escapeHTML(name)}</span></a></span>`;

export const customQuestionsPromptResponse = ({
  event,
  attendee,
  removalPasswordHash,
}: {
  event: Pick<IEvent, "id" | "name">;
  attendee: { id?: string; name: string };
  removalPasswordHash: string;
}) =>
  `${mentionHTML(attendee.id, attendee.name)} The host of ${escapeHTML(event.name)} has a few questions for attendees. You can answer them here: <a href="https://${config.general.domain}/event/${event.id}/answers/${removalPasswordHash}">https://${config.general.domain}/event/${event.id}/answers/${removalPasswordHash}</a>`;

export const successfulRSVPResponse = ({
  event,
  newAttendee,
  fullAttendee,
}: {
  event: IEvent;
  newAttendee: { id?: string; name: string };
  fullAttendee: { _id: string };
}) =>
  `${mentionHTML(newAttendee.id, newAttendee.name)} Thanks for RSVPing! You can remove yourself from the RSVP list by clicking <a href="https://${config.general.domain}/oneclickunattendevent/${event.id}/${fullAttendee._id}">here</a>.`;
