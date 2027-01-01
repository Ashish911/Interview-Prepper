import type { Module } from '../../../catalogue/types'
import { secCorsAndFrontEndRisks } from './corsAndFrontEndRisks'
import { secCrossSiteRequestForgery } from './crossSiteRequestForgery'
import { secCrossSiteScripting } from './crossSiteScripting'
import { secCspAndHeaders } from './cspAndHeaders'

export const browserSecurityModule: Module = {
  id: 'browser-security',
  title: 'Browser Security',
  summary: 'XSS, CSP, CSRF, CORS, and the cookies and headers that help.',
  topics: [secCrossSiteScripting, secCspAndHeaders, secCrossSiteRequestForgery, secCorsAndFrontEndRisks],
}
