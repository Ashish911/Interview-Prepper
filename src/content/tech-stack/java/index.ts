import type { Module } from '../../../catalogue/types'
import { javaCollections } from './javaCollections'
import { javaEqualityAndPatterns } from './javaEqualityAndPatterns'
import { javaExceptions } from './javaExceptions'
import { javaExecutorsAndVirtualThreads } from './javaExecutorsAndVirtualThreads'
import { javaFunctional } from './javaFunctional'
import { javaGcAndDiagnosis } from './javaGcAndDiagnosis'
import { javaGenerics } from './javaGenerics'
import { javaHowJavaRuns } from './javaHowJavaRuns'
import { javaJvmMemory } from './javaJvmMemory'
import { javaModernPlatform } from './javaModernPlatform'
import { javaObjects } from './javaObjects'
import { javaStringsAndWrappers } from './javaStringsAndWrappers'
import { javaThreadsAndLocks } from './javaThreadsAndLocks'

export const javaModule: Module = {
  id: 'java',
  title: 'Java',
  summary: 'How the JVM runs code, objects, collections, generics, exceptions, streams, concurrency and GC.',
  // The masterclass's long parts are split at section boundaries, as its
  // header records.
  topics: [
    javaHowJavaRuns,
    javaObjects,
    javaEqualityAndPatterns,
    javaStringsAndWrappers,
    javaCollections,
    javaGenerics,
    javaExceptions,
    javaFunctional,
    javaThreadsAndLocks,
    javaExecutorsAndVirtualThreads,
    javaJvmMemory,
    javaGcAndDiagnosis,
    javaModernPlatform,
  ],
}
