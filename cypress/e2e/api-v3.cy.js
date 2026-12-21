// cypress/e2e/customers-api.cy.js

const apiUrl = Cypress.expose('API_URL')
const sizes = [
  { name: 'Small', min: 0, max: 99 },
  { name: 'Medium', min: 100, max: 999 },
  { name: 'Enterprise', min: 1000, max: 9999 },
  { name: 'Large Enterprise', min: 10000, max: 49999 },
  { name: 'Very Large Enterprise', min: 50000, max: Infinity }
]
const industries = ['Logistics', 'Retail', 'Technology', 'HR', 'Finance']

describe('GET /customers', () => {
  context('quando a requisição é bem-sucedida', () => {
    it('retorna a estrutura esperada e aplica os valores padrão', () => {
      // Arrange
      const url = `${apiUrl}/customers`

      // Act
      cy.request('GET', url).then(({ status, body }) => {
        const { customers, pageInfo } = body
        const { currentPage, totalPages, totalCustomers } = pageInfo

        // Assert
        expect(status).to.equal(200)
        expect(customers).to.be.an('array').and.not.be.empty
        expect(currentPage).to.equal(1)
        expect(totalPages).to.be.a('number')
        expect(totalCustomers).to.be.a('number')
        expect(customers.length).to.be.at.most(10)

        customers.forEach((customer) => {
          const { id, name, employees, contactInfo, size, industry, address } = customer

          expect(id).to.be.a('number')
          expect(name).to.be.a('string')
          expect(employees).to.be.a('number')
          expect(size).to.be.a('string')
          expect(industry).to.be.a('string')

          if (contactInfo !== null) {
            const { name: contactName, email } = contactInfo
            expect(contactName).to.be.a('string')
            expect(email).to.be.a('string')
          }

          if (address !== null) {
            const { street, city, state, zipCode, country } = address
            expect(street).to.be.a('string')
            expect(city).to.be.a('string')
            expect(state).to.be.a('string')
            expect(zipCode).to.be.a('string')
            expect(country).to.be.a('string')
          }
        })
      })
    })

    it('retorna a página solicitada', () => {
      // Arrange
      const url = `${apiUrl}/customers?page=2`

      // Act
      cy.request('GET', url).then(({ status, body }) => {
        const { pageInfo } = body
        const { currentPage } = pageInfo

        // Assert
        expect(status).to.equal(200)
        expect(currentPage).to.equal(2)
      })
    })

    it('limita a quantidade de clientes retornados', () => {
      // Arrange
      const url = `${apiUrl}/customers?limit=5`

      // Act
      cy.request('GET', url).then(({ status, body }) => {
        const { customers } = body

        // Assert
        expect(status).to.equal(200)
        expect(customers).to.have.length(5)
      })
    })

    sizes.forEach(({ name, min, max }) => {
      it(`filtra clientes pelo porte ${name} e número de funcionários`, () => {
        // Arrange
        const url = `${apiUrl}/customers?size=${encodeURIComponent(name)}&limit=100`

        // Act
        cy.request('GET', url).then(({ status, body }) => {
          const { customers } = body

          // Assert
          expect(status).to.equal(200)
          expect(customers).not.to.be.empty

          customers.forEach((customer) => {
            const { employees, size } = customer
            expect(size).to.equal(name)
            expect(employees).to.be.at.least(min)

            if (max !== Infinity) {
              expect(employees).to.be.at.most(max)
            }
          })
        })
      })
    })

    industries.forEach((industry) => {
      it(`filtra clientes pela indústria ${industry}`, () => {
        // Arrange
        const url = `${apiUrl}/customers?industry=${industry}&limit=100`

        // Act
        cy.request('GET', url).then(({ status, body }) => {
          const { customers } = body

          // Assert
          expect(status).to.equal(200)
          expect(customers).not.to.be.empty

          customers.forEach((customer) => {
            const { industry: customerIndustry } = customer
            expect(customerIndustry).to.equal(industry)
          })
        })
      })
    })
  })

  context('quando os parâmetros são inválidos', () => {
    ;[
      { query: 'page=0', description: 'page igual a 0' },
      { query: 'page=-1', description: 'page igual a -1' },
      { query: 'page=abc', description: 'page não numérico' },
      { query: 'limit=0', description: 'limit igual a 0' },
      { query: 'limit=-1', description: 'limit igual a -1' },
      { query: 'limit=abc', description: 'limit não numérico' },
      { query: 'size=Unsupported', description: 'size não suportado' },
      { query: 'industry=Unsupported', description: 'industry não suportada' }
    ].forEach(({ query, description }) => {
      it(`retorna erro 400 para ${description}`, () => {
        // Arrange
        const url = `${apiUrl}/customers?${query}`

        // Act
        cy.request({
          method: 'GET',
          url,
          failOnStatusCode: false
        }).then(({ status }) => {
          // Assert
          expect(status).to.equal(400)
        })
      })
    })
  })
})