const appUrl = Cypress.expose('MEAL_APP_URL') ||
  'https://meal-suggestion.s3.eu-central-1.amazonaws.com/index.html'

const filterCases = [
  { value: 'all', meal: 'Feijoada (prato quente com alto teor de proteína)' },
  { value: 'salad', meal: 'Salada de quinoa (salada)' },
  { value: 'soup', meal: 'Ramen (sopa)' },
  { value: 'sandwich', meal: 'Sanduíche de milanesa de seitan (sanduíche com alto teor de proteína)' },
  { value: 'hot', meal: 'Feijoada (prato quente com alto teor de proteína)' },
  { value: 'snack', meal: 'Proteína + fruta com aveia (lanche com alto teor de proteína)' },
  { value: 'high-protein', meal: 'Feijoada (prato quente com alto teor de proteína)' }
]

function visitApp() {
  cy.intercept('GET', appUrl).as('appPage')
  cy.visit(`${appUrl}`, {
    onBeforeLoad(window) {
      cy.stub(window.Math, 'random').returns(0)
    }
  })
  cy.wait('@appPage').then(({ response }) => {
    expect(response.statusCode).to.equal(200)
  })
}

describe('Sugestão de refeição vegana', () => {
  context('ao carregar a aplicação', () => {
    it('exibe uma sugestão e seus ingredientes', () => {
      // Arrange
      const expectedMeal = 'Feijoada (prato quente com alto teor de proteína)'

      // Act
      visitApp()

      // Assert
      cy.get('#meal-name').then(($meal) => {
        expect($meal.text()).to.equal(expectedMeal)
      })
      cy.get('#ingredients-label').then(($label) => {
        expect($label.text()).to.equal('Ingredientes:')
      })
      cy.get('#ingredients-list li').then(($ingredients) => {
        expect($ingredients.length).to.be.greaterThan(0)
        expect([...$ingredients].map((item) => item.innerText)).to.include('feijão vermelho')
      })
    })
  })

  context('ao filtrar refeições', () => {
    filterCases.forEach(({ value, meal }) => {
      it(`exibe uma refeição correspondente ao filtro ${value}`, () => {
        // Arrange
        const expectedMeal = meal

        // Act
        visitApp()
        cy.get('#meal-type-filter').select(value)

        // Assert
        cy.get('#meal-name').then(($meal) => {
          expect($meal.text()).to.equal(expectedMeal)
        })
        cy.get('#ingredients-list li').then(($ingredients) => {
          expect($ingredients.length).to.be.greaterThan(0)
        })
      })
    })
  })

  context('ao buscar refeições', () => {
    it('encontra uma refeição pelo nome sem diferenciar maiúsculas e minúsculas', () => {
      // Arrange
      const searchTerm = 'ARROZ E FEIJÃO'

      // Act
      visitApp()
      cy.get('#search-field').type(searchTerm).blur()

      // Assert
      cy.get('#meal-name').then(($meal) => {
        expect($meal.text()).to.equal('Arroz e feijão (prato quente com alto teor de proteína)')
      })
      cy.get('#ingredients-list li').then(($ingredients) => {
        expect([...$ingredients].map((item) => item.innerText)).to.include('arroz')
        expect([...$ingredients].map((item) => item.innerText)).to.include('feijão')
      })
    })


  })
})