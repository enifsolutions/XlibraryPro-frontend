// src/services/axios/AxiosBase.ts
// Follows Ecme's existing pattern — drop-in replacement

import axios from 'axios'
import appConfig from '@/configs/app.config'

const BaseService = axios.create({
    timeout: 60000,
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://192.168.8.135:5000/api',
})

export default BaseService