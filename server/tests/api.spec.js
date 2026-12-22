// tests/api.spec.js

import { test, expect } from '@playwright/test'

const apiUrl = (process.env.API_URL || 'http://localhost:3001').replace(/\/$/, '')
const industries = ['Logistics', 'Retail', 'Technology', 'HR', 'Finance']
const sizeCases = [
  { name: 'Small', min: 0, max: 99 },
  { name: 'Medium', min: 100, max: 999 },
  { name: 'Enterprise', min: 1000, max: 9999 },
  { name: 'Large Enterprise', min: 10000, max: 49999 },
  { name: 'Very Large Enterprise', min: 50000, max: Infinity }
]
const invalidCases = [
  { query: 'page=0', description: 'page igual a 0' },
  { query: 'page=-1', description: 'page igual a -1' },
  { query: 'page=abc', description: 'page não numérico' },
  { query: 'limit=0', description: 'limit igual a 0' },
  { query: 'limit=-1', description: 'limit igual a -1' },
  { query: 'limit=abc', description: 'limit não numérico' },
  { query: 'size=Unsupported', description: 'size não suportado' },
  { query: 'industry=Unsupported', description: 'industry não suportada' }
]

test.describe('GET /customers', () => {
  test.describe('quando a requisição é bem-sucedida', () => {
    test('retorna a estrutura esperada e aplica os valores padrão', async ({ request }) => {
      // Arrange
      const url = `${apiUrl}/customers`

      // Act
      const response = await request.get(url)
      const status = response.status()
      const body = await response.json()
      const { customers, pageInfo } = body
      const { currentPage, totalPages, totalCustomers } = pageInfo

      // Assert
      expect(status).toBe(200)
      expect(customers).toBeInstanceOf(Array)
      expect(customers.length).toBeGreaterThan(0)
      expect(customers.length).toBeLessThanOrEqual(10)
      expect(currentPage).toBe(1)
      expect(totalPages).toEqual(expect.any(Number))
      expect(totalCustomers).toEqual(expect.any(Number))

      for (const customer of customers) {
        const { id, name, employees, contactInfo, size, industry, address } = customer

        expect(id).toEqual(expect.any(Number))
        expect(name).toEqual(expect.any(String))
        expect(employees).toEqual(expect.any(Number))
        expect(industries).toContain(industry)
        expect(size).toEqual(expect.any(String))

        if (employees < 100) expect(size).toBe('Small')
        else if (employees < 1000) expect(size).toBe('Medium')
        else if (employees < 10000) expect(size).toBe('Enterprise')
        else if (employees < 50000) expect(size).toBe('Large Enterprise')
        else expect(size).toBe('Very Large Enterprise')

        if (contactInfo !== null) {
          const { name: contactName, email } = contactInfo
          expect(contactName).toEqual(expect.any(String))
          expect(email).toEqual(expect.any(String))
        }

        if (address !== null) {
          const { street, city, state, zipCode, country } = address
          expect(street).toEqual(expect.any(String))
          expect(city).toEqual(expect.any(String))
          expect(state).toEqual(expect.any(String))
          expect(zipCode).toEqual(expect.any(String))
          expect(country).toEqual(expect.any(String))
        }
      }
    })

    test('retorna a página solicitada', async ({ request }) => {
      // Arrange
      const url = `${apiUrl}/customers?page=2`

      // Act
      const response = await request.get(url)
      const status = response.status()
      const body = await response.json()
      const { pageInfo } = body
      const { currentPage } = pageInfo

      // Assert
      expect(status).toBe(200)
      expect(currentPage).toBe(2)
    })

    test('limita a quantidade de clientes retornados', async ({ request }) => {
      // Arrange
      const url = `${apiUrl}/customers?limit=5`

      // Act
      const response = await request.get(url)
      const status = response.status()
      const body = await response.json()
      const { customers } = body

      // Assert
      expect(status).toBe(200)
      expect(customers).toHaveLength(5)
    })

    for (const { name, min, max } of sizeCases) {
      test(`filtra clientes pelo porte ${name} e número de funcionários`, async ({ request }) => {
        // Arrange
        const url = `${apiUrl}/customers?size=${encodeURIComponent(name)}&limit=100`

        // Act
        const response = await request.get(url)
        const status = response.status()
        const body = await response.json()
        const { customers } = body

        // Assert
        expect(status).toBe(200)
        expect(customers.length).toBeGreaterThan(0)

        for (const customer of customers) {
          const { employees, size } = customer
          expect(size).toBe(name)
          expect(employees).toBeGreaterThanOrEqual(min)

          if (max !== Infinity) {
            expect(employees).toBeLessThanOrEqual(max)
          }
        }
      })
    }

    for (const industry of industries) {
      test(`filtra clientes pela indústria ${industry}`, async ({ request }) => {
        // Arrange
        const url = `${apiUrl}/customers?industry=${industry}&limit=100`

        // Act
        const response = await request.get(url)
        const status = response.status()
        const body = await response.json()
        const { customers } = body

        // Assert
        expect(status).toBe(200)
        expect(customers.length).toBeGreaterThan(0)

        for (const customer of customers) {
          const { industry: customerIndustry } = customer
          expect(customerIndustry).toBe(industry)
        }
      })
    }
  })

  test.describe('quando os parâmetros são inválidos', () => {
    for (const { query, description } of invalidCases) {
      test(`retorna erro 400 para ${description}`, async ({ request }) => {
        // Arrange
        const url = `${apiUrl}/customers?${query}`

        // Act
        const response = await request.get(url)
        const status = response.status()

        // Assert
        expect(status).toBe(400)
      })
    }
  })
})