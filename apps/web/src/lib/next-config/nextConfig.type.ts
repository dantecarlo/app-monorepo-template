import type { NextConfig } from 'next'

export type NextConfigPluginType = (params: {
  config: NextConfig
}) => NextConfig

export type LoadConfigPluginType = (params: {
  path: string
}) => Promise<NextConfigPluginType>
