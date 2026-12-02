const baseUrl = 'http://localhost:5173';
const ownerEmail = "gatesip667@macsnipe.com";
const ownerPassword = "@tester123";
const allowWrites = Cypress.expose('TC10_ALLOW_WRITES') === true || Cypress.expose('TC10_ALLOW_WRITES') === 'true';

const dateAfterDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const loginAsOwner = () => {
  cy.visit(`${baseUrl}/login?returnTo=${encodeURIComponent('/painel/eventos/novo')}`);
  cy.get('#email').should('be.visible').type(ownerEmail);
  cy.get('#password').should('be.visible').type(ownerPassword, { log: false });
  cy.contains('button', 'Entrar').click();
  cy.location('pathname', { timeout: 30000 }).should('eq', '/painel/eventos/novo');
};

describe('TC-10 — Create and edit an event', () => {
  beforeEach(function () {
    if (!ownerEmail || !ownerPassword) {
      this.skip();
    }
    loginAsOwner();
  });

  it('shows a clear validation message when the required title is missing', () => {
    cy.contains('button', 'Cadastrar').click();
    cy.get('[role="alert"]').should('contain.text', 'Informe o título.');
    cy.location('pathname').should('eq', '/painel/eventos/novo');
  });

  it('rejects an end date earlier than the event start date', () => {
    cy.get('#ev-title').type('TC10 - Invalid date range');
    cy.contains('label', 'Data única').click();
    cy.get('#ev-data').type(dateAfterDays(14));
    cy.get('#ev-data-fim').type(dateAfterDays(13));

    cy.contains('button', 'Cadastrar').click();
    cy.on('window:alert', (message) => {
      expect(message).to.equal('Please ensure the end date is not earlier than the start date.');

      cy.location('pathname').should('eq', '/painel/eventos/novo');
  });

  });


  it.only('creates an approved test event, verifies its public detail, and edits the owner record', function () {
    if (!allowWrites) {
      this.skip();
    }

    const uniqueId = Date.now();
    const eventTitle = `TC10 E2E Event ${uniqueId}`;
    const initialDescription = `TC10 test event description ${uniqueId}`;
    const updatedDescription = `TC10 updated description ${uniqueId}`;

    cy.get('#ev-title').type(eventTitle);
    cy.contains('label', 'Data única').click();
    cy.get('#ev-data').type(dateAfterDays(21));
    cy.get('#ev-inicio').type('18:00');
    cy.get('#ev-fim').type('21:00');
    cy.get('#ev-local').type('TC10 Test Venue');
    cy.get('#ev-endereco').type('Rua de Teste, 100');
    cy.get('#ev-bairro').type('Asa Norte');
    cy.get('#ev-desc').type(initialDescription);

    cy.contains('button', 'Cadastrar').click();

    cy.location('pathname', { timeout: 30000 }).should('match', /^\/eventos?\//);
    cy.get('h1').should('contain.text', eventTitle);
    cy.contains(initialDescription).should('be.visible');

    // The event detail page exposes the edit action only to an authorized owner/admin.
    cy.contains('a', 'Editar').should('be.visible').click();
    cy.location('pathname').should('match', /^\/painel\/eventos\//);
    cy.get('#ev-title').should('have.value', eventTitle);
    cy.get('#ev-desc').should('have.value', initialDescription);

    cy.get('#ev-desc').clear().type(updatedDescription);
    cy.contains('button', 'Salvar alterações').click();

    cy.get('h1').should('contain.text', eventTitle);
    cy.contains(updatedDescription).should('be.visible');
  });
});
