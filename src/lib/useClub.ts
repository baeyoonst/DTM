import { useCallback, useEffect, useRef, useState } from 'react'
import type { DashboardData } from '../types'
import { api } from './api'

export default function useClub() {
  const [data,setData]=useState<DashboardData|null>(null)
  const [error,setError]=useState('')
  const [syncing,setSyncing]=useState(false)
  const request=useRef(0)
  const reload=useCallback(async()=>{
    const n=++request.current
    setSyncing(true)
    try {
      const res=await api('dashboard')
      if(!res.ok)throw new Error()
      const update:DashboardData=await res.json()
      if(!Array.isArray(update.rankings)||!update.members||!update.matches)throw new Error()
      if(n===request.current){setData(update);setError('')}
      return true
    }catch{if(n===request.current)setError('클럽 기록을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.');return false}
    finally{if(n===request.current)setSyncing(false)}
  },[])
  useEffect(()=>{
    reload()
    const refresh=()=>{if(document.visibilityState==='visible')reload()}
    const timer=window.setInterval(refresh,20000)
    document.addEventListener('visibilitychange',refresh)
    const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('dtm-records'):null
    if(channel)channel.onmessage=()=>{reload()}
    return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh);channel?.close()}
  },[reload])
  return {data,error,reload,syncing,setData}
}
