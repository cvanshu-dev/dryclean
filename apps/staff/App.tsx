import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView, ScrollView, Text, TextInput, View, Pressable, ActivityIndicator, StyleSheet, RefreshControl} from 'react-native';

type Order = {id:string; status:string; subtotalPaise:number; paidPaise:number; createdAt:string; customer:{name:string;phone:string}; items:{quantity:number;service:{name:string}}[]};
const STATUSES=['CONFIRMED','PICKUP_SCHEDULED','RECEIVED_AT_SHOP','PROCESSING','READY','OUT_FOR_DELIVERY','DELIVERED'];
export default function App(){
 const [base,setBase]=useState('https://your-domain.com'); const [secret,setSecret]=useState(''); const [orders,setOrders]=useState<Order[]>([]); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 const request=useCallback(async(path:string,init:RequestInit={})=>{const response=await fetch(base.replace(/\/$/,'')+path,{...init,headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret,...init.headers}});if(!response.ok)throw new Error((await response.text())||'Request failed ('+response.status+')');return response.json();},[base,secret]);
 const load=useCallback(async()=>{if(!secret)return;setBusy(true);setError('');try{setOrders(await request('/api/admin/orders'));}catch(e){setError(e instanceof Error?e.message:'Unable to load orders');}finally{setBusy(false);}},[request,secret]);
 useEffect(()=>{if(secret)void load();},[secret,load]);
 async function update(id:string,status:string){try{await request('/api/admin/orders/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})});await load();}catch(e){setError(e instanceof Error?e.message:'Update failed');}}
 return <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.page} refreshControl={<RefreshControl refreshing={busy} onRefresh={load}/>}>
 <Text style={s.brand}>DRYCLEAN · STAFF</Text><Text style={s.title}>Orders</Text><Text style={s.sub}>Connect to your deployed shop API. Use a staff credential only; do not put a permanent admin secret in a production APK.</Text>
 <TextInput style={s.input} value={base} onChangeText={setBase} autoCapitalize="none" placeholder="https://your-domain.com"/>
 <TextInput style={s.input} value={secret} onChangeText={setSecret} secureTextEntry placeholder="Temporary API bearer token"/>
 <Pressable style={s.button} onPress={load}><Text style={s.buttonText}>Refresh orders</Text></Pressable>
 {!!error&&<Text style={s.error}>{error}</Text>}
 {busy&&<ActivityIndicator/>}
 {orders.map(o=><View key={o.id} style={s.card}><Text style={s.name}>{o.customer?.name||'Customer'} · {o.customer?.phone}</Text><Text style={s.meta}>{o.id} · {o.status.replaceAll('_',' ')}</Text><Text style={s.meta}>{o.items.map(i=>i.quantity+' × '+i.service.name).join(', ')}</Text><Text style={s.money}>₹{(o.subtotalPaise/100).toFixed(2)} · Paid ₹{(o.paidPaise/100).toFixed(2)}</Text><ScrollView horizontal>{STATUSES.map(st=><Pressable key={st} style={s.smallButton} onPress={()=>update(o.id,st)}><Text style={s.smallText}>{st.replaceAll('_',' ')}</Text></Pressable>)}</ScrollView></View>)}
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:'#f5f7fa'},page:{padding:20,paddingTop:32},brand:{fontSize:12,fontWeight:'800',letterSpacing:2,color:'#0f766e'},title:{fontSize:30,fontWeight:'800',color:'#172033',marginTop:8},sub:{color:'#64748b',lineHeight:20,marginVertical:14},input:{backgroundColor:'#fff',borderColor:'#dbe2ea',borderWidth:1,borderRadius:10,padding:12,marginBottom:10},button:{backgroundColor:'#0f766e',padding:14,borderRadius:10,alignItems:'center',marginBottom:16},buttonText:{color:'#fff',fontWeight:'700'},error:{color:'#b91c1c',marginBottom:12},card:{backgroundColor:'#fff',borderRadius:14,padding:16,marginBottom:12,borderWidth:1,borderColor:'#e2e8f0'},name:{fontSize:17,fontWeight:'700',color:'#172033'},meta:{fontSize:12,color:'#64748b',marginTop:6},money:{fontWeight:'700',marginVertical:10,color:'#0f766e'},smallButton:{backgroundColor:'#e2e8f0',padding:8,borderRadius:8,marginRight:6},smallText:{fontSize:11,fontWeight:'700',color:'#334155'}});
