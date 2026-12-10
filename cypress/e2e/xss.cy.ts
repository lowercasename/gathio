import eventData from "../fixtures/eventData.json";
import groupData from "../fixtures/groupData.json";

// GHSA-p8fq-wq84-9g4x: event and group fields are embedded in an inline
// <script> block and must not be able to break out of it.
const payload = "</script><script>window.__xss = true</script>";

describe("Script injection via event and group fields", () => {
  it("does not execute markup in an event's name or description", () => {
    cy.createEventWithApproval({
      ...eventData,
      eventName: payload,
      eventDescription: payload,
      eventLocation: payload,
      hostName: payload,
    });

    cy.get(".p-name").should("have.text", payload);
    cy.window().its("__xss").should("not.exist");
    cy.window().its("eventData.name").should("equal", payload);
    cy.window().its("eventData.description").should("equal", payload);
  });

  it("does not execute markup in a group's name or description", () => {
    cy.createGroup(
      {
        ...groupData,
        eventGroupName: payload,
        eventGroupDescription: payload,
        hostName: payload,
      },
      false,
    );

    cy.get("#eventGroupName").should("have.text", payload);
    cy.window().its("__xss").should("not.exist");
    cy.window().its("groupData.name").should("equal", payload);
    cy.window().its("groupData.description").should("equal", payload);
  });
});
