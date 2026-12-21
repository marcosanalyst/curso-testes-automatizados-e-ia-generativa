// cypress/e2e/api-v1.cy.js

const apiUrl = Cypress.expose('API_URL')

const sizes = [
  'Small',
  'Medium',
  'Enterprise',
  'Large Enterprise',
  'Very Large Enterprise',
];

const industries = ['Logistics', 'Retail', 'Technology', 'HR', 'Finance'];

function getCustomers(qs = {}) {
  return cy.request({
    method: 'GET',
    url: `${apiUrl}/customers`,
    qs,
  });
}

function expectedSize(employees) {
  if (employees < 100) return 'Small';
  if (employees < 1000) return 'Medium';
  if (employees < 10000) return 'Enterprise';
  if (employees < 50000) return 'Large Enterprise';
  return 'Very Large Enterprise';
}

function assertCustomer(customer) {
  expect(customer).to.include.all.keys(
    'id',
    'name',
    'employees',
    'contactInfo',
    'size',
    'industry',
    'address',
  );

  expect(customer.id).to.be.a('number');
  expect(customer.name).to.be.a('string');
  expect(customer.employees).to.be.a('number');
  expect(sizes).to.include(customer.size);
  expect(customer.size).to.equal(expectedSize(customer.employees));
  expect(industries).to.include(customer.industry);

  if (customer.contactInfo !== null) {
    expect(customer.contactInfo).to.include.all.keys('name', 'email');
    expect(customer.contactInfo.name).to.be.a('string');
    expect(customer.contactInfo.email).to.be.a('string');
  }

  if (customer.address !== null) {
    expect(customer.address).to.include.all.keys(
      'street',
      'city',
      'state',
      'zipCode',
      'country',
    );

    Object.values(customer.address).forEach((value) => {
      expect(value).to.be.a('string');
    });
  }
}

function assertResponse(response, expectedPage, limit) {
  expect(response.status).to.equal(200);
  expect(response.body).to.have.all.keys('customers', 'pageInfo');
  expect(response.body.customers).to.be.an('array');

  const { pageInfo } = response.body;
  expect(pageInfo).to.include.all.keys(
    'currentPage',
    'totalPages',
    'totalCustomers',
  );
  expect(pageInfo.currentPage).to.equal(expectedPage);
  expect(pageInfo.totalPages).to.be.a('number');
  expect(pageInfo.totalCustomers).to.be.a('number');
  expect(response.body.customers.length).to.be.at.most(limit);

  response.body.customers.forEach(assertCustomer);

  if (pageInfo.totalCustomers > 0) {
    expect(pageInfo.totalPages).to.equal(
      Math.ceil(pageInfo.totalCustomers / limit),
    );
  }
}

describe('GET /customers', () => {
  it('uses the default page and limit', () => {
    getCustomers().then((response) => {
      assertResponse(response, 1, 10);
    });
  });

  sizes.forEach((size) => {
    it(`accepts the "${size}" size filter`, () => {
      getCustomers({ size, limit: 10000 }).then((response) => {
        expect(response.status).to.equal(200);
        response.body.customers.forEach((customer) => {
          expect(customer.size).to.equal(size);
        });
      });
    });
  });

  industries.forEach((industry) => {
    it(`accepts the "${industry}" industry filter`, () => {
      getCustomers({ industry, limit: 10000 }).then((response) => {
        expect(response.status).to.equal(200);
        response.body.customers.forEach((customer) => {
          expect(customer.industry).to.equal(industry);
        });
      });
    });
  });

  [
    { page: -1 },
    { page: 'not-a-number' },
    { limit: -1 },
    { limit: 'not-a-number' },
    { size: 'Unsupported Size' },
    { industry: 'Unsupported Industry' },
  ].forEach((query) => {
    it(`returns 400 for invalid query parameters: ${JSON.stringify(query)}`, () => {
      cy.request({
        method: 'GET',
        url: `${apiUrl}/customers`,
        qs: query,
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.equal(400);
      });
    });
  });
});