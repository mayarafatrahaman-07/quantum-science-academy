/*==========================================================
  QUANTUM SCIENCE ACADEMY
  API.JS V5
  PART 1
==========================================================*/

"use strict";

/*==========================================================
  API
==========================================================*/

QSA.API = {

    version : "5.0.0",

    baseURL : "",

    timeout : 15000,

    headers : {

        "Content-Type":"application/json"

    }

};

/*==========================================================
  REQUEST
==========================================================*/

QSA.API.request = async (

    endpoint,

    options = {}

)=>{

    const controller =

    new AbortController();

    const timer =

    setTimeout(

        ()=>controller.abort(),

        QSA.API.timeout

    );

    try{

        const response =

        await fetch(

            QSA.API.baseURL + endpoint,

            {

                ...options,

                headers : {

                    ...QSA.API.headers,

                    ...(options.headers||{})

                },

                signal:

                controller.signal

            }

        );

        clearTimeout(timer);

        if(!response.ok){

            throw new Error(

                `HTTP ${response.status}`

            );

        }

        return await response.json();

    }

    catch(error){

        clearTimeout(timer);

        QSA.log.error(

            error.message

        );

        throw error;

    }

};

/*==========================================================
  GET
==========================================================*/

QSA.API.get = endpoint =>

QSA.API.request(

    endpoint,

    {

        method:"GET"

    }

);

/*==========================================================
  POST
==========================================================*/

QSA.API.post = (

    endpoint,

    data = {}

)=>QSA.API.request(

    endpoint,

    {

        method:"POST",

        body:JSON.stringify(data)

    }

);

/*==========================================================
  PUT
==========================================================*/

QSA.API.put = (

    endpoint,

    data = {}

)=>QSA.API.request(

    endpoint,

    {

        method:"PUT",

        body:JSON.stringify(data)

    }

);

/*==========================================================
  DELETE
==========================================================*/

QSA.API.delete = endpoint =>

QSA.API.request(

    endpoint,

    {

        method:"DELETE"

    }

);

/*==========================================================
  READY
==========================================================*/

QSA.log.success(

    "API V5 Part 1 Ready"

);

/*==========================================================
  END PART 1
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  API.JS V5
  PART 2
==========================================================*/

/*==========================================================
  TOKEN MANAGER
==========================================================*/

QSA.API.token = {

    set(token){

        QSA.storage.set(

            "auth_token",

            token

        );

    },

    get(){

        return QSA.storage.get(

            "auth_token",

            ""

        );

    },

    remove(){

        QSA.storage.remove(

            "auth_token"

        );

    }

};

/*==========================================================
  AUTH HEADERS
==========================================================*/

QSA.API.authHeaders = ()=>{

    const token =

    QSA.API.token.get();

    return token

    ?{

        Authorization:

        `Bearer ${token}`

    }

    :{};

};

/*==========================================================
  FILE UPLOAD
==========================================================*/

QSA.API.upload = async (

    endpoint,

    file,

    field="file"

)=>{

    const form =

    new FormData();

    form.append(

        field,

        file

    );

    const response =

    await fetch(

        QSA.API.baseURL+endpoint,

        {

            method:"POST",

            headers:

            QSA.API.authHeaders(),

            body:form

        }

    );

    return response.json();

};

/*==========================================================
  RETRY
==========================================================*/

QSA.API.retry = async (

    callback,

    attempts=3

)=>{

    let lastError;

    for(

        let i=0;

        i<attempts;

        i++

    ){

        try{

            return await callback();

        }

        catch(error){

            lastError=error;

        }

    }

    throw lastError;

};

/*==========================================================
  ONLINE
==========================================================*/

QSA.API.online = ()=>{

    return navigator.onLine;

};

/*==========================================================
  LOGGER
==========================================================*/

QSA.API.log=(

    method,

    endpoint

)=>{

    QSA.log.info(

        `[${method}] ${endpoint}`

    );

};

/*==========================================================
  AUTH GET
==========================================================*/

QSA.API.authGet = endpoint=>{

    QSA.API.log(

        "GET",

        endpoint

    );

    return QSA.API.request(

        endpoint,

        {

            method:"GET",

            headers:

            QSA.API.authHeaders()

        }

    );

};

/*==========================================================
  AUTH POST
==========================================================*/

QSA.API.authPost=(

    endpoint,

    data={}

)=>{

    QSA.API.log(

        "POST",

        endpoint

    );

    return QSA.API.request(

        endpoint,

        {

            method:"POST",

            headers:

            QSA.API.authHeaders(),

            body:

            JSON.stringify(data)

        }

    );

};

/*==========================================================
  READY
==========================================================*/

QSA.log.success(

    "API V5 Part 2 Ready"

);

/*==========================================================
  END PART 2
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  API.JS V5
  PART 3
==========================================================*/

/*==========================================================
  RESPONSE CACHE
==========================================================*/

QSA.API.cache = new Map();

QSA.API.cachedGet = async (

    endpoint,

    maxAge = 300000

)=>{

    const cache =

    QSA.API.cache.get(endpoint);

    if(

        cache &&

        Date.now()-cache.time<maxAge

    ){

        return cache.data;

    }

    const data =

    await QSA.API.authGet(endpoint);

    QSA.API.cache.set(

        endpoint,

        {

            data,

            time:Date.now()

        }

    );

    return data;

};

/*==========================================================
  CLEAR CACHE
==========================================================*/

QSA.API.clearCache = ()=>{

    QSA.API.cache.clear();

};

/*==========================================================
  REQUEST STATS
==========================================================*/

QSA.API.stats = {

    total : 0,

    success : 0,

    failed : 0

};

/*==========================================================
  SAFE REQUEST
==========================================================*/

QSA.API.safeRequest = async callback=>{

    QSA.API.stats.total++;

    try{

        const result =

        await callback();

        QSA.API.stats.success++;

        return result;

    }

    catch(error){

        QSA.API.stats.failed++;

        QSA.log.error(

            error.message

        );

        throw error;

    }

};

/*==========================================================
  API HEALTH
==========================================================*/

QSA.API.health = ()=>{

    return {

        online :

        navigator.onLine,

        cache :

        QSA.API.cache.size,

        total :

        QSA.API.stats.total,

        success :

        QSA.API.stats.success,

        failed :

        QSA.API.stats.failed

    };

};

/*==========================================================
  RESET STATS
==========================================================*/

QSA.API.resetStats = ()=>{

    QSA.API.stats.total = 0;

    QSA.API.stats.success = 0;

    QSA.API.stats.failed = 0;

};

/*==========================================================
  FREEZE API
==========================================================*/

Object.freeze(

    QSA.API.token

);

/*==========================================================
  READY
==========================================================*/

QSA.log.success(

    "API V5 Ready"

);

console.table({

    Module : "API",

    Version : "5.0.0",

    Status : "Ready"

});

/*==========================================================
  END OF API.JS V5
==========================================================*/