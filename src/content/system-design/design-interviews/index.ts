import type { Module } from '../../../catalogue/types'
import { chatMessaging } from './chatMessaging'
import { collaborativeDocs } from './collaborativeDocs'
import { designReview } from './designReview'
import { famousOutages } from './famousOutages'
import { fileSync } from './fileSync'
import { gameLeaderboard } from './gameLeaderboard'
import { holidayCheckout } from './holidayCheckout'
import { hotelBooking } from './hotelBooking'
import { jobScheduler } from './jobScheduler'
import { liveStreamChat } from './liveStreamChat'
import { metricsPipeline } from './metricsPipeline'
import { multiRegion } from './multiRegion'
import { newYearsCountdown } from './newYearsCountdown'
import { notifications } from './notifications'
import { orderMatching } from './orderMatching'
import { packageTracking } from './packageTracking'
import { pastebin } from './pastebin'
import { payments } from './payments'
import { rateLimiter } from './rateLimiter'
import { rideSharing } from './rideSharing'
import { searchAutocomplete } from './searchAutocomplete'
import { servingAnAiApp } from './servingAnAiApp'
import { sharding } from './sharding'
import { socialNewsFeed } from './socialNewsFeed'
import { ticketFlashSale } from './ticketFlashSale'
import { uniqueIds } from './uniqueIds'
import { urlShortener } from './urlShortener'
import { urlShortenerLaunchDay } from './urlShortenerLaunchDay'
import { videoStreaming } from './videoStreaming'
import { webCrawler } from './webCrawler'

export const designInterviewsModule: Module = {
  id: 'design-interviews',
  title: 'Design Interviews',
  summary: 'Thirty worked system design interviews that draw on every Module above.',
  // One Topic per worked interview, each with its own Source Document, in
  // the order of the docs' numbers.
  topics: [
    urlShortener,
    rateLimiter,
    pastebin,
    urlShortenerLaunchDay,
    socialNewsFeed,
    chatMessaging,
    notifications,
    ticketFlashSale,
    searchAutocomplete,
    uniqueIds,
    videoStreaming,
    rideSharing,
    webCrawler,
    payments,
    metricsPipeline,
    sharding,
    collaborativeDocs,
    gameLeaderboard,
    multiRegion,
    jobScheduler,
    fileSync,
    holidayCheckout,
    packageTracking,
    famousOutages,
    hotelBooking,
    liveStreamChat,
    servingAnAiApp,
    orderMatching,
    designReview,
    newYearsCountdown,
  ],
}
