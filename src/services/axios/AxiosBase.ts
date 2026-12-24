// src/services/axios/AxiosBase.ts
// Follows Ecme's existing pattern — drop-in replacement

import axios, { AxiosError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import { endSessionIfStillValid, getAccessToken } from './accessToken'

const BaseService = axios.create({
    timeout: 60000,
    baseURL: process.env.NEXT_PUBLIC_API_URL,
})

type Retried = InternalAxiosRequestConfig & { retried?: boolean }

const bearerOf = (config: InternalAxiosRequestConfig) =>
    String(config.headers.Authorization ?? '').replace('Bearer ', '')

BaseService.interceptors.request.use(async (config) => {
    const token = await getAccessToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

BaseService.interceptors.response.use(undefined, async (error: AxiosError) => {
    const { response } = error
    const config = error.config as Retried | undefined

    if (response?.status === 403) {
        // The shape of the API's validation errors, so that every page shows it.
        response.data = {
            errors: {
                Permission: ['You do not have permission to do this.'],
            },
        }
    }

    if (response?.status === 401 && config) {
        const rejected = bearerOf(config)
        if (!config.retried) {
            const token = await getAccessToken(rejected)
            if (token && token !== rejected) {
                config.retried = true
                return BaseService(config)
            }
        }
        await endSessionIfStillValid(rejected)
    }

    return Promise.reject(error)
})

export default BaseService
