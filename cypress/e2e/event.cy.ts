import eventData from "../fixtures/eventData.json";
import { sha256Hex } from "../support/sha256";

const toDatetimeLocalUTC = (date: Date) => date.toISOString().slice(0, 16);

describe("Events", () => {
  beforeEach(() => {
    cy.visit("/new");
    cy.get("#showNewEventFormButton").click();

    cy.get("#eventName").type(eventData.eventName);
    cy.get("#eventLocation").type(eventData.eventLocation);
    // These are datetime-local inputs
    cy.get("#eventStart").type(eventData.eventStart);
    cy.get("#eventEnd").type(eventData.eventEnd);

    cy.get("select#timezone + span.select2").click();
    cy.get(".select2-results__option")
      .contains(eventData.timezone)
      .click({ force: true });

    cy.get("#eventDescription").type(eventData.eventDescription);
    cy.get("#eventURL").type(eventData.eventURL);

    cy.get("#hostName").type(eventData.hostName);
    cy.get("#creatorEmail").type(eventData.creatorEmail);

    if (eventData.interactionCheckbox) {
      cy.get("#interactionCheckbox").check();
    }

    if (eventData.joinCheckbox) {
      cy.get("#joinCheckbox").check();
    }

    if (eventData.maxAttendeesCheckbox) {
      cy.get("#maxAttendees").type(eventData.maxAttendees.toString());
    }

    // Submit the form
    cy.get("#newEventFormSubmit").click();

    // Wait for the new page to load
    cy.url({ timeout: 10000 }).should("not.include", "/new");

    // Get the new event ID from the URL
    cy.url().then((url) => {
      const [eventID, editToken] = url.split("/").pop().split("?");
      cy.wrap(eventID).as("eventID");
      cy.wrap(editToken).as("editToken");
    });
  });
  it("creates a new event", function () {
    // Check that all the data is correct
    cy.get(".p-name").should("have.text", eventData.eventName);
    cy.get(".p-location").should("have.text", eventData.eventLocation);
    cy.get(".p-summary").should("contain.text", eventData.eventDescription);
    cy.get("#hosted-by").should(
      "contain.text",
      `Hosted by ${eventData.hostName}`,
    );
    cy.get("#attendees-alert").should("contain.text", "10 spots remaining");
    cy.get(".dt-duration").should(
      "contain.text",
      "Tuesday 1 January 2030 from 12:00 am to 1:00 am (EST)",
    );
  });

  it("allows you to attend an event - visible in public list", function () {
    cy.get("button#attendEvent").click();
    cy.get("#attendModal").should("be.visible");
    // The focus wait sees out Bootstrap's fade transition, which ends by
    // stealing focus to the modal, swallowing keystrokes typed until then
    cy.get("#attendModal").should("have.focus");
    cy.get("#attendeeName").type("Test Attendee");
    cy.get("#attendeeNumber").focus();
    cy.get("#attendeeNumber").clear();
    cy.get("#attendeeNumber").type("2");
    cy.get("form#attendEventForm").submit();
    cy.get("#attendees-alert").should("contain.text", "8 spots remaining");
    cy.get(".attendeesList").should("contain.text", "Test Attendee (2 people)");
  });

  it("allows you to attend an event - hidden from public list", function () {
    cy.get("button#attendEvent").click();
    cy.get("#attendModal").should("be.visible");
    cy.get("#attendModal").should("have.focus");
    cy.get("#attendeeName").type("Test Attendee");
    cy.get("#attendeeNumber").focus();
    cy.get("#attendeeNumber").clear();
    cy.get("#attendeeNumber").type("2");
    cy.get("#attendeeVisible").uncheck();
    cy.get("form#attendEventForm").submit();
    cy.get("#attendees-alert").should("contain.text", "8 spots remaining");
    cy.get(".attendeesList").should("contain.text", "Test Attendee");
    cy.get(".attendeesList").should("contain.text", "hidden");
  });

  it("allows you to comment on an event with line breaks", function () {
    cy.get("#commentAuthor").type("Test Author");
    cy.get("#commentContent").type("First Line{enter}Second Line");
    cy.get("#postComment").click();
    cy.get(".comment").should("contain.text", "Test Author");
    cy.get(".commentContent")
      .should("contain.text", "First Line\nSecond Line")
      .and("have.css", "white-space", "pre-line");
  });

  // Regression test for #250, where every reply failed with a database error
  it("allows you to reply to a comment with line breaks", function () {
    cy.get("#commentAuthor").type("Test Author");
    cy.get("#commentContent").type("Test Comment");
    cy.get("#postComment").click();
    cy.get(".comment").should("contain.text", "Test Comment");

    cy.get(".comment .openReplyBox").first().click();
    cy.get(".comment #replyAuthor").type("Reply Author");
    cy.get(".comment #replyContent").type("First Line{enter}Second Line");
    cy.get(".comment #postReply").click();

    cy.get(".comment .repliesContainer").should("contain.text", "Reply Author");
    cy.get(".comment .repliesContainer .commentContent")
      .should("contain.text", "First Line\nSecond Line")
      .and("have.css", "white-space", "pre-line");
    cy.contains("Database error").should("not.exist");
  });

  it("rejects comments longer than the configured limit", function () {
    cy.setCookie(
      "cypressConfigOverride",
      JSON.stringify({
        general: {
          max_comment_length: 10,
        },
      }),
    );
    cy.visit(`/${this.eventID}`);
    cy.get("#commentContent").should("have.attr", "maxlength", "10");

    cy.request({
      method: "POST",
      url: `/post/comment/${this.eventID}/`,
      form: true,
      failOnStatusCode: false,
      body: {
        commentAuthor: "Test Author",
        commentContent: "12345678901",
      },
    }).then((response) => {
      expect(response.status).to.eq(400);
      expect(response.body).to.contain("at most 10 characters");
    });

    cy.visit(`/${this.eventID}`);
    cy.get(".comment").should("not.exist");
  });

  it("displays the ActivityPub featured post", function () {
    cy.log(this.eventID);

    cy.request({
      url: `/${this.eventID}/featured`,
      headers: {
        Accept:
          'application/ld+json; profile="https://www.w3.org/ns/activitystreams"',
      },
    }).then((response) => {
      expect(response.body).to.have.property("@context");
      expect(response.body).to.have.property("id");
      expect(response.body).to.have.property("type");
      expect(response.body).to.have.property("orderedItems");
      expect(response.body.orderedItems)
        .to.be.an("array")
        .and.to.have.lengthOf(1);
      const featuredPost = response.body.orderedItems[0];
      expect(featuredPost).to.have.property("@context");
      expect(featuredPost).to.have.property("id");
      expect(featuredPost).to.have.property("type");
      expect(featuredPost).to.have.property("name");
      expect(featuredPost).to.have.property("content");
      expect(featuredPost).to.have.property("attributedTo");
    });
  });

  it("responds correctly to ActivityPub webfinger requests", function () {
    cy.request({
      url: `/.well-known/webfinger?resource=acct:${
        this.eventID
      }@${new URL(Cypress.config("baseUrl") as string).host}`,
      headers: {
        Accept:
          'application/ld+json; profile="https://www.w3.org/ns/activitystreams"',
      },
    }).then((response) => {
      expect(response.body).to.have.property("subject");
      expect(response.body).to.have.property("links");
      expect(response.body.links).to.be.an("array").and.to.have.lengthOf(1);
      const link = response.body.links[0];
      expect(link).to.have.property("rel");
      expect(link).to.have.property("type");
      expect(link).to.have.property("href");
    });
  });

  it("edits an event", function () {
    cy.get("#editEvent").click();

    // The edit form is the same as the new form, so we can just re-use the same selectors
    // but we need to clear the fields first
    cy.get("#editEventForm #eventName").focus();
    cy.get("#editEventForm #eventName").clear();
    cy.get("#editEventForm #eventLocation").focus();
    cy.get("#editEventForm #eventLocation").clear();
    cy.get("#editEventForm #eventStart").focus();
    cy.get("#editEventForm #eventStart").clear();
    cy.get("#editEventForm #eventEnd").focus();
    cy.get("#editEventForm #eventEnd").clear();
    cy.get("#editEventForm #eventDescription").focus();
    cy.get("#editEventForm #eventDescription").clear();
    cy.get("#editEventForm #eventURL").focus();
    cy.get("#editEventForm #eventURL").clear();
    cy.get("#editEventForm #hostName").focus();
    cy.get("#editEventForm #hostName").clear();
    cy.get("#editEventForm #creatorEmail").focus();
    cy.get("#editEventForm #creatorEmail").clear();
    cy.get("#editEventForm #maxAttendees").focus();
    cy.get("#editEventForm #maxAttendees").clear();

    cy.get("#editEventForm #eventName").type("Edited Event Name");
    cy.get("#editEventForm #eventLocation").type("Edited Event Location");
    // These are datetime-local inputs
    cy.get("#editEventForm #eventStart").type("2030-12-01T00:00");
    cy.get("#editEventForm #eventEnd").type("2030-12-01T01:00");

    cy.get("#editEventForm select#timezone + span.select2").click();
    cy.get(".select2-results__option")
      .contains("Australia/Sydney")
      .click({ force: true });

    cy.get("#editEventForm #eventDescription").type("Edited Event Description");
    cy.get("#editEventForm #eventURL").type("https://edited.example.com");
    cy.get("#editEventForm #hostName").type("Edited Name");
    cy.get("#editEventForm #creatorEmail").type("edited@example.com");

    cy.get("#editEventForm #interactionCheckbox").uncheck();

    cy.get("#editEventForm #joinCheckbox").uncheck();

    // Submit the form
    cy.get("#editEventForm").submit();

    // Wait for the modal to not be visible
    cy.get("#editModal").should("not.be.visible");

    // Check that all the data is correct
    cy.get(".p-name").should("have.text", "Edited Event Name");
    cy.get(".p-location").should("have.text", "Edited Event Location");
    cy.get(".p-summary").should("contain.text", "Edited Event Description");
    cy.get("#hosted-by").should("contain.text", "Hosted by Edited Name");
    cy.get(".dt-duration").should(
      "contain.text",
      "Sunday 1 December 2030 from 12:00 am to 1:00 am",
    );
    cy.get(".dt-duration")
      .invoke("text")
      .should("match", /AE(D|S)T/);
    // Check that the comment form is not visible
    cy.get("#postComment").should("not.exist");
    // Check that the attendee form is not visible
    cy.get("#attendEvent").should("not.exist");
  });

  it("allows editing an event after it starts", function () {
    const updatedEventName = "Edited While";
    const oneHour = 60 * 60 * 1000;
    const startedEventStart = toDatetimeLocalUTC(
      new Date(Date.now() - oneHour),
    );
    const startedEventEnd = toDatetimeLocalUTC(new Date(Date.now() + oneHour));

    cy.get("#editEvent").click();
    cy.get("#editModal").should("have.focus");

    cy.get("#editEventForm #eventName").focus();
    cy.get("#editEventForm #eventName").clear();
    cy.get("#editEventForm #eventName").type(updatedEventName);

    cy.get("#editEventForm #eventStart").focus();
    cy.get("#editEventForm #eventStart").clear();
    cy.get("#editEventForm #eventStart").type(startedEventStart);

    cy.get("#editEventForm #eventEnd").focus();
    cy.get("#editEventForm #eventEnd").clear();
    cy.get("#editEventForm #eventEnd").type(startedEventEnd);

    cy.get("#editEventForm select#timezone + span.select2").click();
    cy.get(".select2-results__option")
      .contains("Etc/UTC")
      .click({ force: true });

    cy.get("#editEventForm").submit();

    cy.get(".p-name").should("have.text", updatedEventName);
  });

  it("allows editing an event after it ends, and closes its comments", function () {
    const oneHour = 60 * 60 * 1000;
    const endedEventStart = toDatetimeLocalUTC(
      new Date(Date.now() - 2 * oneHour),
    );
    const endedEventEnd = toDatetimeLocalUTC(new Date(Date.now() - oneHour));

    // The event has not ended yet, so comments are open
    cy.get("#postComment").should("exist");

    cy.get("#editEvent").click();
    cy.get("#editModal").should("have.focus");

    // Comments stay open after the event by default; switch that off
    cy.get("#editEventForm #commentsAfterEndCheckbox").should("be.checked");
    cy.get("#editEventForm #commentsAfterEndCheckbox").uncheck();

    cy.get("#editEventForm #eventStart").focus();
    cy.get("#editEventForm #eventStart").clear();
    cy.get("#editEventForm #eventStart").type(endedEventStart);

    cy.get("#editEventForm #eventEnd").focus();
    cy.get("#editEventForm #eventEnd").clear();
    cy.get("#editEventForm #eventEnd").type(endedEventEnd);

    cy.get("#editEventForm select#timezone + span.select2").click();
    cy.get(".select2-results__option")
      .contains("Etc/UTC")
      .click({ force: true });

    cy.get("#editEventForm").submit();

    // Comments are closed now that the event has ended...
    cy.get("#commentsClosed").should("be.visible");
    cy.get("#postComment").should("not.exist");
    // ...and not just in the UI
    cy.request({
      method: "POST",
      url: `/post/comment/${this.eventID}/`,
      form: true,
      failOnStatusCode: false,
      body: {
        commentAuthor: "Spam Bot",
        commentContent: "Spam",
      },
    }).then((response) => {
      expect(response.status).to.eq(403);
    });

    // The event is still editable, so the host can reopen comments
    cy.get("#editEvent").should("not.be.disabled").click();
    cy.get("#editModal").should("have.focus");
    cy.get("#editEventForm #eventName").focus();
    cy.get("#editEventForm #eventName").clear();
    cy.get("#editEventForm #eventName").type("Edited After");
    cy.get("#editEventForm #commentsAfterEndCheckbox").check();
    cy.get("#editEventForm").submit();

    cy.get(".p-name").should("have.text", "Edited After");
    cy.get("#commentsClosed").should("not.exist");
    cy.get("#commentAuthor").type("Test Author");
    cy.get("#commentContent").type("Thanks for coming!");
    cy.get("#postComment").click();
    cy.get(".comment").should("contain.text", "Thanks for coming!");
  });

  it("sets a group for an event", function () {
    // For this we need to create a group first. This will load the group edit token
    // into our localStorage, and will then appear in the group select dropdown.
    // We then go back to the event page, edit the event, and set the group.
    cy.createGroup({
      eventGroupName: "Test Group",
      eventGroupDescription: "Test Group Description",
      eventGroupURL: "https://example.com",
      hostName: "Test Host",
      creatorEmail: "test@example.com",
    });

    cy.visit(`/${this.eventID}`);
    cy.url().should("include", this.editToken);

    cy.get("#editEvent").click();
    cy.get("#editEventForm #eventGroupCheckbox").check();
    cy.get("select#eventGroupSelect + span.select2").click();
    cy.get(".select2-results__option")
      .contains("Test Group")
      .click({ force: true });
    cy.get("#editEventForm").submit();

    cy.get("#editModal").should("not.be.visible");

    cy.get("#event-group").should("contain.text", "Test Group");
  });

  it("removes you from the event with a one-click unattend link", function () {
    cy.get("button#attendEvent").click();
    cy.get("#attendModal").should("be.visible");
    cy.get("#attendModal").should("have.focus");
    cy.get("#attendeeName").type("Test Attendee");
    cy.get("#attendeeNumber").focus();
    cy.get("#attendeeNumber").clear();
    cy.get("#attendeeNumber").type("2");
    // The field is filled by a request made when the modal opens
    cy.get("#removalPassword")
      .invoke("val")
      .should("not.be.empty")
      .then((removalPassword) => {
        cy.wrap(removalPassword).as("removalPassword");
        cy.log(this.removalPassword);
        cy.get("form#attendEventForm").submit();
        cy.get("#attendees-alert").should("contain.text", "8 spots remaining");
        cy.get(".attendeesList").should(
          "contain.text",
          "Test Attendee (2 people)",
        );
        cy.window()
          .then((win) => sha256Hex(win, String(removalPassword)))
          .then((removalPasswordHash) => {
            // Open the link as from an email, in a browser with no stored
            // removal password. With one, the event page reloads itself onto
            // the attendee's own link and drops the confirmation message.
            cy.clearAllLocalStorage();
            cy.visit(`/event/${this.eventID}/unattend/${removalPasswordHash}`);
          });
        cy.get("#event__message").should(
          "contain.text",
          "You have been removed from this event.",
        );
        cy.get("#attendees-alert").should("contain.text", "10 spots remaining");
        cy.get("#eventAttendees").should("contain.text", "No attendees yet!");
      });
  });

  it("does not remove an attendee through a link keyed on their database id", function () {
    cy.get("button#attendEvent").click();
    cy.get("#attendModal").should("be.visible");
    cy.get("#attendModal").should("have.focus");
    cy.get("#attendeeName").type("Test Attendee");
    cy.get("form#attendEventForm").submit();
    cy.get(".attendeesList").should("contain.text", "Test Attendee");

    // The host's page carries the attendee id for the approve/remove buttons
    cy.get('[data-attendee-name="Test Attendee"]')
      .invoke("attr", "data-attendee-id")
      .should("match", /^[0-9a-f]{24}$/)
      .then((attendeeID) => {
        cy.request(`/oneclickunattendevent/${this.eventID}/${attendeeID}`);
      });

    // Other visitors don't get the id, and the attendee is still there.
    // Forget the stored edit token first, or the page reloads as the host.
    cy.clearAllLocalStorage();
    cy.visit(`/${this.eventID}`);
    cy.get('[data-attendee-name="Test Attendee"]').should(
      "have.attr",
      "data-attendee-id",
      "",
    );
    cy.get(".attendeesList").should("contain.text", "Test Attendee");
  });
  describe("Query string editing tokens", function () {
    it("given a valid editing token is in the URL, should add it to localStorage", function () {
      cy.visit(`/${this.eventID}?${this.editToken}`).then(() => {
        expect(localStorage.getItem("editTokens")).to.include(
          this.editToken.split("=")[1],
        );
      });
    });

    it("given an invalid editing token is in the URL, should delete it from the URL", function () {
      cy.visit(`/${this.eventID}?e=invalid`).then(() => {
        expect(localStorage.getItem("editTokens")).to.not.include("invalid");
      });
    });

    it("given a valid editing token in localStorage, should add it to the URL", function () {
      cy.visit(`/${this.eventID}`).then(() => {
        cy.url().should("include", this.editToken);
      });
    });

    it("given an invalid editing token in localStorage, should remove it from localStorage", function () {
      cy.clearAllLocalStorage();
      localStorage.setItem("editTokens", "invalid");
      cy.visit(`/${this.eventID}`).then(() => {
        const editTokens = localStorage.getItem("editTokens");
        if (editTokens !== null) {
          expect(editTokens).to.not.include("invalid");
        } else {
          // If it's null, the invalid token was successfully removed
          expect(editTokens).to.be.null;
        }
      });
    });
  });
});
