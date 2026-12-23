const appUrl = Cypress.expose('MEAL_APP_URL') ||
  'https://meal-suggestion.s3.eu-central-1.amazonaws.com/index.html'

function visitApp() {
  cy.visit(`${appUrl}`, {
    onBeforeLoad(window) {
      cy.stub(window.Math, 'random').returns(0.7)
    }
  })
}

describe('Sugestão de refeição vegana', () => {
  context('ao abrir a aplicação', () => {
    it('exibe o título, os filtros e os controles de busca', () => {
      // Arrange
      visitApp()

      // Act
      cy.get('h1').then(($heading) => {
        const heading = $heading.text()

        // Assert
        expect(heading).to.contain('Refeição vegana')
      })

      cy.get('label[for="meal-type-filter"]').should('have.text', 'Tipo:')
      cy.get('#meal-type-filter').should('be.visible')
      cy.get('label[for="search-field"]').should('have.text', 'Busca:')
      cy.get('#search-field')
        .should('be.visible')
        .and('have.attr', 'placeholder', 'Ex: Arroz e feijão')
      cy.get('#search-container button[type="submit"]')
        .should('be.visible')
        .and('have.text', 'Buscar')
    })
  })

  context('ao filtrar refeições', () => {
    it('exibe Iron Energy e seus ingredientes ao selecionar Saladas', () => {
      // Arrange
      visitApp()

      // Act
      cy.get('#meal-type-filter').select('salad')

      // Assert
      cy.get('#meal-name').should('have.text', 'Iron Energy (salada)')
      cy.get('#ingredients-label').should('have.text', 'Ingredientes:')
      cy.get('#ingredients-list li').then(($items) => {
        const ingredients = [...$items].map((item) => item.innerText)

        expect(ingredients).to.deep.equal([
          'folhas',
          'quinoa',
          'cranberries',
          'nozes',
          'uva verde',
          'molho agridoce',
          'brocolis',
          'repolho'
        ])
      })
    })
  })

  context('ao buscar refeições', () => {
    it('exibe a refeição correspondente ao nome pesquisado', () => {
      // Arrange
      visitApp()

      // Act
      cy.get('#search-field').type('  ARROZ E FEIJÃO  ').blur()

      // Assert
      cy.get('#meal-name')
        .should('have.text', 'Arroz e feijão (prato quente com alto teor de proteína)')
      cy.get('#ingredients-list li').then(($items) => {
        const ingredients = [...$items].map((item) => item.innerText)

        expect(ingredients).to.include('arroz')
        expect(ingredients).to.include('feijão')
      })
    })

    it('limpa o campo ao clicar em Buscar após preencher a busca', () => {
      // Arrange
      visitApp()
      cy.get('#search-field').type('arroz')

      // Act
      cy.get('#search-container button[type="submit"]').click()

      // Assert
      cy.get('#search-field').should('have.value', '')
    })
  })
})