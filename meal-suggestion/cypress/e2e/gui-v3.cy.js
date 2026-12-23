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

function visitApp(randomValues = [0]) {
  let randomCall = 0

  cy.visit(`${appUrl}`, {
    onBeforeLoad(window) {
      cy.stub(window.Math, 'random').callsFake(() => {
        const value = randomValues[randomCall] ?? 0
        randomCall += 1
        return value
      })
    }
  })
}

describe('Aplicação Meal Suggestion', () => {
  context('ao carregar a aplicação', () => {
    it('exibe os controles, a refeição inicial e seus ingredientes', () => {
      // Arrange

      // Act
      visitApp()

      // Assert
      cy.get('h1').should('contain.text', 'Refeição vegana')
      cy.get('#meal-type-filter').should('be.visible').and('have.value', 'all')
      cy.get('#meal-type-filter option').then(($options) => {
        const optionValues = [...$options].map((option) => option.value)

        expect(optionValues).to.deep.equal([
          'all',
          'salad',
          'soup',
          'sandwich',
          'hot',
          'snack',
          'high-protein'
        ])
      })
      cy.get('label[for="meal-type-filter"]').should('have.text', 'Tipo:')
      cy.get('label[for="search-field"]').should('have.text', 'Busca:')
      cy.get('#search-field')
        .should('be.visible')
        .and('have.attr', 'placeholder', 'Ex: Arroz e feijão')
      cy.get('#search-container button[type="submit"]')
        .should('be.visible')
        .and('have.text', 'Buscar')
      cy.get('#meal-name').should('have.text', filterCases[0].meal)
      cy.get('#ingredients-label').should('have.text', 'Ingredientes:')
      cy.get('#ingredients-list li').then(($items) => {
        const ingredients = [...$items].map((item) => item.innerText)

        expect(ingredients).to.deep.equal([
          'feijão vermelho',
          'abobrinha',
          'cenoura',
          'cebola',
          'alho',
          'couve',
          'laranja'
        ])
      })
    })
  })

  context('ao filtrar refeições', () => {
    filterCases.forEach(({ value, meal }) => {
      it(`filtra refeições pela opção ${value}`, () => {
        // Arrange
        visitApp()

        // Act
        cy.get('#meal-type-filter').select(value)

        // Assert
        cy.get('#meal-type-filter').should('have.value', value)
        cy.get('#meal-name').should('have.text', meal)
        cy.get('#ingredients-list li').its('length').should('be.greaterThan', 0)
      })
    })

    it('seleciona uma refeição com alto teor de proteína ao usar esse filtro', () => {
      // Arrange
      visitApp([0, 0.999])

      // Act
      cy.get('#meal-type-filter').select('high-protein')

      // Assert
      cy.get('#meal-name').should(
        'have.text',
        'Sorvete caseiro (lanche com alto teor de proteína)'
      )
      cy.get('#ingredients-list li').its('length').should('be.greaterThan', 0)
    })

    it('limpa a busca ao alterar o filtro', () => {
      // Arrange
      visitApp()
      cy.get('#search-field').type('Arroz e feijão').blur()

      // Act
      cy.get('#meal-type-filter').select('salad')

      // Assert
      cy.get('#search-field').should('have.value', '')
      cy.get('#meal-name').should('have.text', 'Salada de quinoa (salada)')
    })
  })

  context('ao buscar refeições', () => {
    it('encontra uma refeição ignorando maiúsculas e espaços externos', () => {
      // Arrange
      visitApp()

      // Act
      cy.get('#search-field').type('  ARROZ E FEIJÃO  ').blur()

      // Assert
      cy.get('#meal-name').should(
        'have.text',
        'Arroz e feijão (prato quente com alto teor de proteína)'
      )
      cy.get('#ingredients-list li').then(($items) => {
        const ingredients = [...$items].map((item) => item.innerText)

        expect(ingredients).to.include('arroz')
        expect(ingredients).to.include('feijão')
      })
    })

    it('mantém a sugestão atual quando não encontra correspondência', () => {
      // Arrange
      visitApp()
      cy.get('#meal-name').invoke('text').as('currentMeal')
      cy.get('#ingredients-list').invoke('text').as('currentIngredients')

      // Act
      cy.get('#search-field').type('refeição inexistente').blur()

      // Assert
      cy.get('@currentMeal').then((currentMeal) => {
        cy.get('#meal-name').should('have.text', currentMeal)
      })
      cy.get('@currentIngredients').then((currentIngredients) => {
        cy.get('#ingredients-list').should('have.text', currentIngredients)
      })
    })

    it('busca somente entre as refeições do filtro selecionado', () => {
      // Arrange
      visitApp()
      cy.get('#meal-type-filter').select('salad')

      // Act
      cy.get('#search-field').type('Arroz e feijão').blur()

      // Assert
      cy.get('#meal-name').should('have.text', 'Salada de quinoa (salada)')
    })

    it('limpa o campo ao clicar em Buscar com texto preenchido', () => {
      // Arrange
      visitApp()
      cy.get('#search-field').type('Arroz e feijão')

      // Act
      cy.get('#search-container button[type="submit"]').click()

      // Assert
      cy.get('#search-field').should('have.value', '')
      cy.get('#meal-name').should(
        'have.text',
        'Arroz e feijão (prato quente com alto teor de proteína)'
      )
    })

    it('gera outra sugestão ao clicar em Buscar com o campo vazio', () => {
      // Arrange
      visitApp([0, 0.5])

      // Act
      cy.get('#search-container button[type="submit"]').click()

      // Assert
      cy.get('#meal-name').should('not.have.text', 'Feijoada (prato quente com alto teor de proteína)')
      cy.get('#ingredients-list li').its('length').should('be.greaterThan', 0)
    })
  })
})