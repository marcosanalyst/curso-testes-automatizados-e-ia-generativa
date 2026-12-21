// cypress/e2e/customers-api.cy.js

const apiUrl = Cypress.expose('API_URL')

const sizes = [
  'Small',
  'Medium',
  'Enterprise',
  'Large Enterprise',
  'Very Large Enterprise',
]

const industries = ['Logistics', 'Retail', 'Technology', 'HR', 'Finance']

function getExpectedSize(employees) {
  if (employees < 100) return 'Small'
  if (employees < 1000) return 'Medium'
  if (employees < 10000) return 'Enterprise'
  if (employees < 50000) return 'Large Enterprise'
  return 'Very Large Enterprise'
}

function assertCustomer(customer) {
  const { id, name, employees, contactInfo, size, industry, address } = customer

  expect(id).to.be.a('number')
  expect(name).to.be.a('string')
  expect(employees).to.be.a('number')
  expect(sizes).to.include(size)
  expect(size).to.equal(getExpectedSize(employees))
  expect(industries).to.include(industry)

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
}

function assertPageInfo(pageInfo, page, limit) {
  const { currentPage, totalPages, totalCustomers } = pageInfo

  expect(currentPage).to.equal(page)
  expect(totalPages).to.be.a('number')
  expect(totalCustomers).to.be.a('number')

  if (totalCustomers > 0) {
    expect(totalPages).to.equal(Math.ceil(totalCustomers / limit))
  }
}

describe('GET /customers', () => {
  it('returns customers using default pagination', () => {
    cy.request('GET', `${apiUrl}/customers`).then(({ status, body }) => {
      const { customers, pageInfo } = body

      expect(status).to.equal(200)
      expect(customers).to.be.an('array')
      customers.forEach(assertCustomer)
      assertPageInfo(pageInfo, 1, 10)
    })
  })

  it('filters customers by page, limit, size, and industry', () => {
    const url = `${apiUrl}/customers?page=2&limit=10&size=Medium&industry=Technology`

    cy.request('GET', url).then(({ status, body }) => {
      const { customers, pageInfo } = body

      expect(status).to.equal(200)
      expect(customers).to.be.an('array')
      expect(customers.length).to.be.at.most(10)
      customers.forEach((customer) => {
        const { size, industry } = customer
        assertCustomer(customer)
        expect(size).to.equal('Medium')
        expect(industry).to.equal('Technology')
      })
      assertPageInfo(pageInfo, 2, 10)
    })
  })

  sizes.forEach((size) => {
    it(`accepts the ${size} size filter`, () => {
      const url = `${apiUrl}/customers?size=${size}`

      cy.request('GET', url).then(({ status, body }) => {
        const { customers } = body

        expect(status).to.equal(200)
        customers.forEach((customer) => {
          const { size: customerSize } = customer
          assertCustomer(customer)
          expect(customerSize).to.equal(size)
        })
      })
    })
  })

  industries.forEach((industry) => {
    it(`accepts the ${industry} industry filter`, () => {
      const url = `${apiUrl}/customers?industry=${industry}`

      cy.request('GET', url).then(({ status, body }) => {
        const { customers } = body

        expect(status).to.equal(200)
        customers.forEach((customer) => {
          const { industry: customerIndustry } = customer
          assertCustomer(customer)
          expect(customerIndustry).to.equal(industry)
        })
      })
    })
  })

  it('returns 400 for a negative page', () => {
    cy.request({
      method: 'GET',
      url: `${apiUrl}/customers?page=-1`,
      failOnStatusCode: false,
    }).then(({ status }) => {
      expect(status).to.equal(400)
    })
  })

  it('returns 400 for a non-numeric page', () => {
    cy.request({
      method: 'GET',
      url: `${apiUrl}/customers?page=invalid`,
      failOnStatusCode: false,
    }).then(({ status }) => {
      expect(status).to.equal(400)
    })
  })

  it('returns 400 for a negative limit', () => {
    cy.request({
      method: 'GET',
      url: `${apiUrl}/customers?limit=-1`,
      failOnStatusCode: false,
    }).then(({ status }) => {
      expect(status).to.equal(400)
    })
  })

  it('returns 400 for a non-numeric limit', () => {
    cy.request({
      method: 'GET',
      url: `${apiUrl}/customers?limit=invalid`,
      failOnStatusCode: false,
    }).then(({ status }) => {
      expect(status).to.equal(400)
    })
  })

  it('returns 400 for an unsupported size', () => {
    cy.request({
      method: 'GET',
      url: `${apiUrl}/customers?size=Unsupported`,
      failOnStatusCode: false,
    }).then(({ status }) => {
      expect(status).to.equal(400)
    })
  })

  it('returns 400 for an unsupported industry', () => {
    cy.request({
      method: 'GET',
      url: `${apiUrl}/customers?industry=Unsupported`,
      failOnStatusCode: false,
    }).then(({ status }) => {
      expect(status).to.equal(400)
    })
  })
})