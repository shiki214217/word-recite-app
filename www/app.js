(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/.pnpm/@capacitor+core@9.2.0/node_modules/@capacitor/core/dist/index.js
  var ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp, SystemBarsStyle, SystemBarType, SystemBarsPluginWeb, SystemBars;
  var init_dist = __esm({
    "node_modules/.pnpm/@capacitor+core@9.2.0/node_modules/@capacitor/core/dist/index.js"() {
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins = cap.Plugins = cap.Plugins || {};
        const getPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const isNativePlatform = () => getPlatform() !== "web";
        const isPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const getPluginHeader = (pluginName) => {
          var _a;
          return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
        };
        const handleError = (err) => win.console.error(err);
        const registeredPlugins = /* @__PURE__ */ new Map();
        const registerPlugin2 = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a, _b;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
              }
            } else if (impl) {
              return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
            const remove = async () => {
              const callbackId = await call;
              await removeListener({
                eventName,
                callbackId
              });
            };
            const p = new Promise((resolve2) => call.then(() => resolve2({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
          });
          return proxy;
        };
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      WebPlugin = class {
        constructor() {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          var _a;
          return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          if (index !== -1) {
            this.listeners[eventName].splice(index, 1);
          }
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve2, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve2(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
      (function(SystemBarsStyle2) {
        SystemBarsStyle2["Dark"] = "DARK";
        SystemBarsStyle2["Light"] = "LIGHT";
        SystemBarsStyle2["Default"] = "DEFAULT";
      })(SystemBarsStyle || (SystemBarsStyle = {}));
      (function(SystemBarType2) {
        SystemBarType2["StatusBar"] = "StatusBar";
        SystemBarType2["NavigationBar"] = "NavigationBar";
      })(SystemBarType || (SystemBarType = {}));
      SystemBarsPluginWeb = class extends WebPlugin {
        async setStyle() {
          this.unavailable("not available for web");
        }
        async getStyle() {
          throw this.unavailable("not available for web");
        }
        async setAnimation() {
          this.unavailable("not available for web");
        }
        async show() {
          this.unavailable("not available for web");
        }
        async hide() {
          this.unavailable("not available for web");
        }
      };
      SystemBars = registerPlugin("SystemBars", {
        web: () => new SystemBarsPluginWeb()
      });
    }
  });

  // node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/definitions.js
  var Style, Animation, StatusBarAnimation, StatusBarStyle;
  var init_definitions = __esm({
    "node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/definitions.js"() {
      (function(Style2) {
        Style2["Dark"] = "DARK";
        Style2["Light"] = "LIGHT";
        Style2["Default"] = "DEFAULT";
      })(Style || (Style = {}));
      (function(Animation2) {
        Animation2["None"] = "NONE";
        Animation2["Slide"] = "SLIDE";
        Animation2["Fade"] = "FADE";
      })(Animation || (Animation = {}));
      StatusBarAnimation = Animation;
      StatusBarStyle = Style;
    }
  });

  // node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/index.js
  var esm_exports = {};
  __export(esm_exports, {
    Animation: () => Animation,
    StatusBar: () => StatusBar,
    StatusBarAnimation: () => StatusBarAnimation,
    StatusBarStyle: () => StatusBarStyle,
    Style: () => Style
  });
  var StatusBar;
  var init_esm = __esm({
    "node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/index.js"() {
      init_dist();
      init_definitions();
      StatusBar = registerPlugin("StatusBar");
    }
  });

  // node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/definitions.js
  var QueueStrategy;
  var init_definitions2 = __esm({
    "node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/definitions.js"() {
      (function(QueueStrategy2) {
        QueueStrategy2[QueueStrategy2["Flush"] = 0] = "Flush";
        QueueStrategy2[QueueStrategy2["Add"] = 1] = "Add";
      })(QueueStrategy || (QueueStrategy = {}));
    }
  });

  // node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    TextToSpeechWeb: () => TextToSpeechWeb
  });
  var TextToSpeechWeb;
  var init_web = __esm({
    "node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/web.js"() {
      init_dist();
      TextToSpeechWeb = class extends WebPlugin {
        constructor() {
          super();
          this.speechSynthesis = null;
          if ("speechSynthesis" in window) {
            this.speechSynthesis = window.speechSynthesis;
            window.addEventListener("beforeunload", () => {
              this.stop();
            });
          }
        }
        async speak(options) {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          await this.stop();
          const speechSynthesis = this.speechSynthesis;
          const utterance = this.createSpeechSynthesisUtterance(options);
          return new Promise((resolve2, reject) => {
            utterance.onend = () => {
              resolve2();
            };
            utterance.onerror = (event) => {
              reject(event);
            };
            speechSynthesis.speak(utterance);
          });
        }
        async stop() {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          this.speechSynthesis.cancel();
        }
        async getSupportedLanguages() {
          const voices = this.getSpeechSynthesisVoices();
          const languages = voices.map((voice) => voice.lang);
          const filteredLanguages = languages.filter((v, i, a) => a.indexOf(v) == i);
          return { languages: filteredLanguages };
        }
        async getSupportedVoices() {
          const voices = this.getSpeechSynthesisVoices();
          return { voices };
        }
        async isLanguageSupported(options) {
          const result2 = await this.getSupportedLanguages();
          const isLanguageSupported = result2.languages.includes(options.lang);
          return { supported: isLanguageSupported };
        }
        async openInstall() {
          this.throwUnimplementedError();
        }
        createSpeechSynthesisUtterance(options) {
          const voices = this.getSpeechSynthesisVoices();
          const utterance = new SpeechSynthesisUtterance();
          const { text, lang, rate, pitch, volume, voice } = options;
          if (voice !== void 0) {
            utterance.voice = voices[voice];
          }
          if (volume !== void 0) {
            utterance.volume = volume >= 0 && volume <= 1 ? volume : 1;
          }
          if (rate !== void 0) {
            utterance.rate = rate >= 0.1 && rate <= 10 ? rate : 1;
          }
          if (pitch !== void 0) {
            utterance.pitch = pitch >= 0 && pitch <= 2 ? pitch : 2;
          }
          if (lang) {
            utterance.lang = lang;
          }
          utterance.text = text;
          return utterance;
        }
        getSpeechSynthesisVoices() {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          if (!this.supportedVoices || this.supportedVoices.length < 1) {
            this.supportedVoices = this.speechSynthesis.getVoices();
          }
          return this.supportedVoices;
        }
        throwUnsupportedError() {
          throw this.unavailable("SpeechSynthesis API not available in this browser.");
        }
        throwUnimplementedError() {
          throw this.unimplemented("Not implemented on web.");
        }
      };
    }
  });

  // node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/index.js
  var esm_exports2 = {};
  __export(esm_exports2, {
    QueueStrategy: () => QueueStrategy,
    TextToSpeech: () => TextToSpeech
  });
  var TextToSpeech;
  var init_esm2 = __esm({
    "node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/index.js"() {
      init_dist();
      init_definitions2();
      TextToSpeech = registerPlugin("TextToSpeech", {
        web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.TextToSpeechWeb())
      });
      if ("speechSynthesis" in window) {
        window.speechSynthesis;
      }
    }
  });

  // node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/definitions.js
  var Weekday;
  var init_definitions3 = __esm({
    "node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/definitions.js"() {
      (function(Weekday2) {
        Weekday2[Weekday2["Sunday"] = 1] = "Sunday";
        Weekday2[Weekday2["Monday"] = 2] = "Monday";
        Weekday2[Weekday2["Tuesday"] = 3] = "Tuesday";
        Weekday2[Weekday2["Wednesday"] = 4] = "Wednesday";
        Weekday2[Weekday2["Thursday"] = 5] = "Thursday";
        Weekday2[Weekday2["Friday"] = 6] = "Friday";
        Weekday2[Weekday2["Saturday"] = 7] = "Saturday";
      })(Weekday || (Weekday = {}));
    }
  });

  // node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/web.js
  var web_exports2 = {};
  __export(web_exports2, {
    LocalNotificationsWeb: () => LocalNotificationsWeb
  });
  var LocalNotificationsWeb;
  var init_web2 = __esm({
    "node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/web.js"() {
      init_dist();
      LocalNotificationsWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.pending = [];
          this.deliveredNotifications = [];
          this.hasNotificationSupport = () => {
            if (!("Notification" in window) || !Notification.requestPermission) {
              return false;
            }
            if (Notification.permission !== "granted") {
              try {
                new Notification("");
              } catch (e) {
                if (e instanceof Error && e.name === "TypeError") {
                  return false;
                }
              }
            }
            return true;
          };
        }
        async getDeliveredNotifications() {
          const deliveredSchemas = [];
          for (const notification of this.deliveredNotifications) {
            const deliveredSchema = {
              title: notification.title,
              id: parseInt(notification.tag),
              body: notification.body
            };
            deliveredSchemas.push(deliveredSchema);
          }
          return {
            notifications: deliveredSchemas
          };
        }
        async removeDeliveredNotifications(delivered) {
          for (const toRemove of delivered.notifications) {
            const found = this.deliveredNotifications.find((n) => n.tag === String(toRemove.id));
            found === null || found === void 0 ? void 0 : found.close();
            this.deliveredNotifications = this.deliveredNotifications.filter(() => !found);
          }
        }
        async removeDeliveredNotificationsById(options) {
          for (const id of options.ids) {
            const found = this.deliveredNotifications.find((n) => n.tag === String(id));
            found === null || found === void 0 ? void 0 : found.close();
            this.deliveredNotifications = this.deliveredNotifications.filter((n) => n !== found);
          }
        }
        async removeAllDeliveredNotifications() {
          for (const notification of this.deliveredNotifications) {
            notification.close();
          }
          this.deliveredNotifications = [];
        }
        async getByIds(options) {
          const ids = options.ids.map((id) => String(id));
          const scheduled = this.pending.filter((n) => ids.includes(String(n.id)));
          const delivered = this.deliveredNotifications.filter((n) => ids.includes(n.tag)).map((n) => this.deliveredToSchema(n));
          return { notifications: [...scheduled, ...delivered] };
        }
        async getAll(options) {
          const scheduled = [...this.pending];
          const delivered = this.deliveredNotifications.map((n) => this.deliveredToSchema(n));
          if ((options === null || options === void 0 ? void 0 : options.state) === "SCHEDULED") {
            return { notifications: scheduled };
          }
          if ((options === null || options === void 0 ? void 0 : options.state) === "TRIGGERED") {
            return { notifications: delivered };
          }
          return { notifications: [...scheduled, ...delivered] };
        }
        deliveredToSchema(notification) {
          return {
            title: notification.title,
            id: parseInt(notification.tag),
            body: notification.body
          };
        }
        async createChannel() {
          throw this.unimplemented("Not implemented on web.");
        }
        async deleteChannel() {
          throw this.unimplemented("Not implemented on web.");
        }
        async listChannels() {
          throw this.unimplemented("Not implemented on web.");
        }
        async schedule(options) {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          for (const notification of options.notifications) {
            this.sendNotification(notification);
          }
          return {
            notifications: options.notifications.map((notification) => ({
              id: notification.id
            }))
          };
        }
        async update(options) {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const updated = [];
          for (const notification of options.notifications) {
            const index = this.pending.findIndex((n) => n.id === notification.id);
            if (index === -1) {
              continue;
            }
            this.pending.splice(index, 1);
            this.sendNotification(notification);
            updated.push(notification);
          }
          return {
            notifications: updated.map((notification) => ({ id: notification.id }))
          };
        }
        async getPending() {
          return {
            notifications: this.pending
          };
        }
        async cancelAll() {
          this.pending = [];
        }
        async registerActionTypes() {
          throw this.unimplemented("Not implemented on web.");
        }
        async cancel(pending) {
          this.pending = this.pending.filter((notification) => !pending.notifications.find((n) => n.id === notification.id));
        }
        async areEnabled() {
          const { display } = await this.checkPermissions();
          return {
            value: display === "granted"
          };
        }
        async changeExactNotificationSetting() {
          throw this.unimplemented("Not implemented on web.");
        }
        async checkExactNotificationSetting() {
          throw this.unimplemented("Not implemented on web.");
        }
        async requestPermissions() {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const display = this.transformNotificationPermission(await Notification.requestPermission());
          return { display };
        }
        async checkPermissions() {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const display = this.transformNotificationPermission(Notification.permission);
          return { display };
        }
        transformNotificationPermission(permission) {
          switch (permission) {
            case "granted":
              return "granted";
            case "denied":
              return "denied";
            default:
              return "prompt";
          }
        }
        sendPending() {
          var _a;
          const toRemove = [];
          const now = (/* @__PURE__ */ new Date()).getTime();
          for (const notification of this.pending) {
            if (((_a = notification.schedule) === null || _a === void 0 ? void 0 : _a.at) && notification.schedule.at.getTime() <= now) {
              this.buildNotification(notification);
              toRemove.push(notification);
            }
          }
          this.pending = this.pending.filter((notification) => !toRemove.find((n) => n === notification));
        }
        sendNotification(notification) {
          var _a;
          if ((_a = notification.schedule) === null || _a === void 0 ? void 0 : _a.at) {
            const diff = notification.schedule.at.getTime() - (/* @__PURE__ */ new Date()).getTime();
            this.pending.push(notification);
            setTimeout(() => {
              this.sendPending();
            }, diff);
            return;
          }
          this.buildNotification(notification);
        }
        buildNotification(notification) {
          const localNotification = new Notification(notification.title, {
            body: notification.body,
            tag: String(notification.id)
          });
          localNotification.addEventListener("click", this.onClick.bind(this, notification), false);
          localNotification.addEventListener("show", this.onShow.bind(this, notification), false);
          localNotification.addEventListener("close", () => {
            this.deliveredNotifications = this.deliveredNotifications.filter(() => !this);
          }, false);
          this.deliveredNotifications.push(localNotification);
          return localNotification;
        }
        onClick(notification) {
          const data = {
            actionId: "tap",
            notification
          };
          this.notifyListeners("localNotificationActionPerformed", data);
        }
        onShow(notification) {
          this.notifyListeners("localNotificationReceived", notification);
        }
      };
    }
  });

  // node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/index.js
  var esm_exports3 = {};
  __export(esm_exports3, {
    LocalNotifications: () => LocalNotifications,
    Weekday: () => Weekday
  });
  var LocalNotifications;
  var init_esm3 = __esm({
    "node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/index.js"() {
      init_dist();
      init_definitions3();
      LocalNotifications = registerPlugin("LocalNotifications", {
        web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.LocalNotificationsWeb())
      });
    }
  });

  // node_modules/.pnpm/@capacitor+synapse@1.0.4/node_modules/@capacitor/synapse/dist/synapse.mjs
  function s(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return new Proxy({}, {
            get(w, o) {
              return (c, p, r) => {
                const i = t.Capacitor.Plugins[n];
                if (i === void 0) {
                  r(new Error(`Capacitor plugin ${n} not found`));
                  return;
                }
                if (typeof i[o] != "function") {
                  r(new Error(`Method ${o} not found in Capacitor plugin ${n}`));
                  return;
                }
                (async () => {
                  try {
                    const a = await i[o](c);
                    p(a);
                  } catch (a) {
                    r(a);
                  }
                })();
              };
            }
          });
        }
      }
    );
  }
  function u(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return t.cordova.plugins[n];
        }
      }
    );
  }
  function f(t = false) {
    typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t ? s(window) : window.cordova !== void 0 && u(window));
  }
  var init_synapse = __esm({
    "node_modules/.pnpm/@capacitor+synapse@1.0.4/node_modules/@capacitor/synapse/dist/synapse.mjs"() {
    }
  });

  // node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/definitions.js
  var Directory, Encoding, FilesystemDirectory, FilesystemEncoding;
  var init_definitions4 = __esm({
    "node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/definitions.js"() {
      (function(Directory2) {
        Directory2["Documents"] = "DOCUMENTS";
        Directory2["Data"] = "DATA";
        Directory2["Library"] = "LIBRARY";
        Directory2["Cache"] = "CACHE";
        Directory2["External"] = "EXTERNAL";
        Directory2["ExternalStorage"] = "EXTERNAL_STORAGE";
        Directory2["ExternalCache"] = "EXTERNAL_CACHE";
        Directory2["LibraryNoCloud"] = "LIBRARY_NO_CLOUD";
        Directory2["Temporary"] = "TEMPORARY";
      })(Directory || (Directory = {}));
      (function(Encoding2) {
        Encoding2["UTF8"] = "utf8";
        Encoding2["ASCII"] = "ascii";
        Encoding2["UTF16"] = "utf16";
      })(Encoding || (Encoding = {}));
      FilesystemDirectory = Directory;
      FilesystemEncoding = Encoding;
    }
  });

  // node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/web.js
  var web_exports3 = {};
  __export(web_exports3, {
    FilesystemWeb: () => FilesystemWeb
  });
  function resolve(path) {
    const posix = path.split("/").filter((item) => item !== ".");
    const newPosix = [];
    posix.forEach((item) => {
      if (item === ".." && newPosix.length > 0 && newPosix[newPosix.length - 1] !== "..") {
        newPosix.pop();
      } else {
        newPosix.push(item);
      }
    });
    return newPosix.join("/");
  }
  function isPathParent(parent, children) {
    parent = resolve(parent);
    children = resolve(children);
    const pathsA = parent.split("/");
    const pathsB = children.split("/");
    return parent !== children && pathsA.every((value, index) => value === pathsB[index]);
  }
  var FilesystemWeb;
  var init_web3 = __esm({
    "node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/web.js"() {
      init_dist();
      init_definitions4();
      FilesystemWeb = class _FilesystemWeb extends WebPlugin {
        constructor() {
          super(...arguments);
          this.DB_VERSION = 1;
          this.DB_NAME = "Disc";
          this._writeCmds = ["add", "put", "delete"];
          this.downloadFile = async (options) => {
            var _a, _b;
            const requestInit = buildRequestInit(options, options.webFetchExtra);
            const response = await fetch(options.url, requestInit);
            let blob;
            if (!options.progress)
              blob = await response.blob();
            else if (!(response === null || response === void 0 ? void 0 : response.body))
              blob = new Blob();
            else {
              const reader = response.body.getReader();
              let bytes = 0;
              const chunks = [];
              const contentType = response.headers.get("content-type");
              const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
              while (true) {
                const { done, value } = await reader.read();
                if (done)
                  break;
                chunks.push(value);
                bytes += (value === null || value === void 0 ? void 0 : value.length) || 0;
                const status = {
                  url: options.url,
                  bytes,
                  contentLength
                };
                this.notifyListeners("progress", status);
              }
              const allChunks = new Uint8Array(bytes);
              let position = 0;
              for (const chunk of chunks) {
                if (typeof chunk === "undefined")
                  continue;
                allChunks.set(chunk, position);
                position += chunk.length;
              }
              blob = new Blob([allChunks.buffer], { type: contentType || void 0 });
            }
            const result2 = await this.writeFile({
              path: options.path,
              directory: (_a = options.directory) !== null && _a !== void 0 ? _a : void 0,
              recursive: (_b = options.recursive) !== null && _b !== void 0 ? _b : false,
              data: blob
            });
            return { path: result2.uri, blob };
          };
        }
        readFileInChunks(_options, _callback) {
          throw this.unavailable("Method not implemented.");
        }
        async initDb() {
          if (this._db !== void 0) {
            return this._db;
          }
          if (!("indexedDB" in window)) {
            throw this.unavailable("This browser doesn't support IndexedDB");
          }
          return new Promise((resolve2, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
            request.onupgradeneeded = _FilesystemWeb.doUpgrade;
            request.onsuccess = () => {
              this._db = request.result;
              resolve2(request.result);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => {
              console.warn("db blocked");
            };
          });
        }
        static doUpgrade(event) {
          const eventTarget = event.target;
          const db = eventTarget.result;
          switch (event.oldVersion) {
            case 0:
            case 1:
            default: {
              if (db.objectStoreNames.contains("FileStorage")) {
                db.deleteObjectStore("FileStorage");
              }
              const store = db.createObjectStore("FileStorage", { keyPath: "path" });
              store.createIndex("by_folder", "folder");
            }
          }
        }
        async dbRequest(cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const req = store[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        async dbIndexRequest(indexName, cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const index = store.index(indexName);
              const req = index[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        getPath(directory, uriPath) {
          const cleanedUriPath = uriPath !== void 0 ? uriPath.replace(/^[/]+|[/]+$/g, "") : "";
          let fsPath = "";
          if (directory !== void 0)
            fsPath += "/" + directory;
          if (uriPath !== "")
            fsPath += "/" + cleanedUriPath;
          return fsPath;
        }
        async clear() {
          const conn = await this.initDb();
          const tx = conn.transaction(["FileStorage"], "readwrite");
          const store = tx.objectStore("FileStorage");
          store.clear();
        }
        /**
         * Read a file from disk
         * @param options options for the file read
         * @return a promise that resolves with the read file data result
         */
        async readFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          return { data: entry.content ? entry.content : "" };
        }
        /**
         * Write a file to disk in the specified location on device
         * @param options options for the file write
         * @return a promise that resolves with the file write result
         */
        async writeFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const doRecursive = options.recursive;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: doRecursive
              });
            }
          }
          if (!encoding && !(data instanceof Blob)) {
            data = data.indexOf(",") >= 0 ? data.split(",")[1] : data;
            if (!this.isBase64String(data))
              throw Error("The supplied data is not valid base64 content.");
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data instanceof Blob ? data.size : data.length,
            ctime: now,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
          return {
            uri: pathObj.path
          };
        }
        /**
         * Append to a file on disk in the specified location on device
         * @param options options for the file append
         * @return a promise that resolves with the file write result
         */
        async appendFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const now = Date.now();
          let ctime = now;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: true
              });
            }
          }
          if (!encoding && !this.isBase64String(data))
            throw Error("The supplied data is not valid base64 content.");
          if (occupiedEntry !== void 0) {
            if (occupiedEntry.content instanceof Blob) {
              throw Error("The occupied entry contains a Blob object which cannot be appended to.");
            }
            if (occupiedEntry.content !== void 0 && !encoding) {
              data = btoa(atob(occupiedEntry.content) + atob(data));
            } else {
              data = occupiedEntry.content + data;
            }
            ctime = occupiedEntry.ctime;
          }
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data.length,
            ctime,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Delete a file from disk
         * @param options options for the file delete
         * @return a promise that resolves with the deleted file data result
         */
        async deleteFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          if (entries.length !== 0)
            throw Error("Folder is not empty.");
          await this.dbRequest("delete", [path]);
        }
        /**
         * Create a directory.
         * @param options options for the mkdir
         * @return a promise that resolves with the mkdir result
         */
        async mkdir(options) {
          const path = this.getPath(options.directory, options.path);
          const doRecursive = options.recursive;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const depth = (path.match(/\//g) || []).length;
          const parentEntry = await this.dbRequest("get", [parentPath]);
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (depth === 1)
            throw Error("Cannot create Root directory");
          if (occupiedEntry !== void 0)
            throw Error("Current directory does already exist.");
          if (!doRecursive && depth !== 2 && parentEntry === void 0)
            throw Error("Parent directory must exist");
          if (doRecursive && depth !== 2 && parentEntry === void 0) {
            const parentArgPath = parentPath.substr(parentPath.indexOf("/", 1));
            await this.mkdir({
              path: parentArgPath,
              directory: options.directory,
              recursive: doRecursive
            });
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "directory",
            size: 0,
            ctime: now,
            mtime: now
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Remove a directory
         * @param options the options for the directory remove
         */
        async rmdir(options) {
          const { path, directory, recursive } = options;
          const fullPath = this.getPath(directory, path);
          const entry = await this.dbRequest("get", [fullPath]);
          if (entry === void 0)
            throw Error("Folder does not exist.");
          if (entry.type !== "directory")
            throw Error("Requested path is not a directory");
          const readDirResult = await this.readdir({ path, directory });
          if (readDirResult.files.length !== 0 && !recursive)
            throw Error("Folder is not empty");
          for (const entry2 of readDirResult.files) {
            const entryPath = `${path}/${entry2.name}`;
            const entryObj = await this.stat({ path: entryPath, directory });
            if (entryObj.type === "file") {
              await this.deleteFile({ path: entryPath, directory });
            } else {
              await this.rmdir({ path: entryPath, directory, recursive });
            }
          }
          await this.dbRequest("delete", [fullPath]);
        }
        /**
         * Return a list of files from the directory (not recursive)
         * @param options the options for the readdir operation
         * @return a promise that resolves with the readdir directory listing result
         */
        async readdir(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (options.path !== "" && entry === void 0)
            throw Error("Folder does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          const files = await Promise.all(entries.map(async (e) => {
            let subEntry = await this.dbRequest("get", [e]);
            if (subEntry === void 0) {
              subEntry = await this.dbRequest("get", [e + "/"]);
            }
            return {
              name: e.substring(path.length + 1),
              type: subEntry.type,
              size: subEntry.size,
              ctime: subEntry.ctime,
              mtime: subEntry.mtime,
              uri: subEntry.path
            };
          }));
          return { files };
        }
        /**
         * Return full File URI for a path and directory
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async getUri(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          return {
            uri: (entry === null || entry === void 0 ? void 0 : entry.path) || path
          };
        }
        /**
         * Return data about a file
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async stat(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          if (entry === void 0)
            throw Error("Entry does not exist.");
          return {
            name: entry.path.substring(path.length + 1),
            type: entry.type,
            size: entry.size,
            ctime: entry.ctime,
            mtime: entry.mtime,
            uri: entry.path
          };
        }
        /**
         * Rename a file or directory
         * @param options the options for the rename operation
         * @return a promise that resolves with the rename result
         */
        async rename(options) {
          await this._copy(options, true);
          return;
        }
        /**
         * Copy a file or directory
         * @param options the options for the copy operation
         * @return a promise that resolves with the copy result
         */
        async copy(options) {
          return this._copy(options, false);
        }
        async requestPermissions() {
          return { publicStorage: "granted" };
        }
        async checkPermissions() {
          return { publicStorage: "granted" };
        }
        /**
         * Function that can perform a copy or a rename
         * @param options the options for the rename operation
         * @param doRename whether to perform a rename or copy operation
         * @return a promise that resolves with the result
         */
        async _copy(options, doRename = false) {
          let { toDirectory } = options;
          const { to, from, directory: fromDirectory } = options;
          if (!to || !from) {
            throw Error("Both to and from must be provided");
          }
          if (!toDirectory) {
            toDirectory = fromDirectory;
          }
          const fromPath = this.getPath(fromDirectory, from);
          const toPath = this.getPath(toDirectory, to);
          if (fromPath === toPath) {
            return {
              uri: toPath
            };
          }
          if (isPathParent(fromPath, toPath)) {
            throw Error("To path cannot contain the from path");
          }
          let toObj;
          try {
            toObj = await this.stat({
              path: to,
              directory: toDirectory
            });
          } catch (_a) {
            const toPathComponents = to.split("/");
            toPathComponents.pop();
            const toPath2 = toPathComponents.join("/");
            if (toPathComponents.length > 0) {
              const toParentDirectory = await this.stat({
                path: toPath2,
                directory: toDirectory
              });
              if (toParentDirectory.type !== "directory") {
                throw new Error("Parent directory of the to path is a file");
              }
            }
          }
          if (toObj && toObj.type === "directory") {
            throw new Error("Cannot overwrite a directory with a file");
          }
          const fromObj = await this.stat({
            path: from,
            directory: fromDirectory
          });
          const updateTime = async (path, ctime2, mtime) => {
            const fullPath = this.getPath(toDirectory, path);
            const entry = await this.dbRequest("get", [fullPath]);
            entry.ctime = ctime2;
            entry.mtime = mtime;
            await this.dbRequest("put", [entry]);
          };
          const ctime = fromObj.ctime ? fromObj.ctime : Date.now();
          switch (fromObj.type) {
            // The "from" object is a file
            case "file": {
              const file = await this.readFile({
                path: from,
                directory: fromDirectory
              });
              if (doRename) {
                await this.deleteFile({
                  path: from,
                  directory: fromDirectory
                });
              }
              let encoding;
              if (!(file.data instanceof Blob) && !this.isBase64String(file.data)) {
                encoding = Encoding.UTF8;
              }
              const writeResult = await this.writeFile({
                path: to,
                directory: toDirectory,
                data: file.data,
                encoding
              });
              if (doRename) {
                await updateTime(to, ctime, fromObj.mtime);
              }
              return writeResult;
            }
            case "directory": {
              if (toObj) {
                throw Error("Cannot move a directory over an existing object");
              }
              try {
                await this.mkdir({
                  path: to,
                  directory: toDirectory,
                  recursive: false
                });
                if (doRename) {
                  await updateTime(to, ctime, fromObj.mtime);
                }
              } catch (_b) {
              }
              const contents = (await this.readdir({
                path: from,
                directory: fromDirectory
              })).files;
              for (const filename of contents) {
                await this._copy({
                  from: `${from}/${filename.name}`,
                  to: `${to}/${filename.name}`,
                  directory: fromDirectory,
                  toDirectory
                }, doRename);
              }
              if (doRename) {
                await this.rmdir({
                  path: from,
                  directory: fromDirectory
                });
              }
            }
          }
          return {
            uri: toPath
          };
        }
        isBase64String(str) {
          try {
            return btoa(atob(str)) == str;
          } catch (_a) {
            return false;
          }
        }
      };
      FilesystemWeb._debug = true;
    }
  });

  // node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/index.js
  var esm_exports4 = {};
  __export(esm_exports4, {
    Directory: () => Directory,
    Encoding: () => Encoding,
    Filesystem: () => Filesystem,
    FilesystemDirectory: () => FilesystemDirectory,
    FilesystemEncoding: () => FilesystemEncoding
  });
  var Filesystem;
  var init_esm4 = __esm({
    "node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/index.js"() {
      init_dist();
      init_synapse();
      init_definitions4();
      Filesystem = registerPlugin("Filesystem", {
        web: () => Promise.resolve().then(() => (init_web3(), web_exports3)).then((m) => new m.FilesystemWeb())
      });
      f();
    }
  });

  // node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/definitions.js
  var init_definitions5 = __esm({
    "node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/definitions.js"() {
    }
  });

  // node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/web.js
  var web_exports4 = {};
  __export(web_exports4, {
    ShareWeb: () => ShareWeb
  });
  var ShareWeb;
  var init_web4 = __esm({
    "node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/web.js"() {
      init_dist();
      ShareWeb = class extends WebPlugin {
        async canShare() {
          if (typeof navigator === "undefined" || !navigator.share) {
            return { value: false };
          } else {
            return { value: true };
          }
        }
        async share(options) {
          if (typeof navigator === "undefined" || !navigator.share) {
            throw this.unavailable("Share API not available in this browser");
          }
          await navigator.share({
            title: options.title,
            text: options.text,
            url: options.url
          });
          return {};
        }
      };
    }
  });

  // node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/index.js
  var esm_exports5 = {};
  __export(esm_exports5, {
    Share: () => Share
  });
  var Share;
  var init_esm5 = __esm({
    "node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/index.js"() {
      init_dist();
      init_definitions5();
      Share = registerPlugin("Share", {
        web: () => Promise.resolve().then(() => (init_web4(), web_exports4)).then((m) => new m.ShareWeb())
      });
    }
  });

  // src/sample-deck.json
  var sample_deck_default = {
    name: "示例词库 · 日常积累",
    words: [
      { word: "abandon", phonetic: "/əˈbændən/", meaning: "v. 放弃；抛弃", example: "He decided to abandon the plan.", forms: "过去分词 abandoned · 过去式 abandoned · 现在分词 abandoning · 第三人称单数 abandons", synonyms: "desert, desolate, empty, forsake, give, give up" },
      { word: "ability", phonetic: "/əˈbɪləti/", meaning: "n. 能力；才能", example: "She has the ability to solve problems quickly.", forms: "复数 abilities", synonyms: "power" },
      { word: "accept", phonetic: "/əkˈsept/", meaning: "vt. 接受；承认；同意", example: "She decided to accept the job offer.", forms: "过去分词 accepted · 过去式 accepted · 现在分词 accepting · 第三人称单数 accepts", synonyms: "admit, assume, bear, consent, go for, have" },
      { word: "access", phonetic: "/ˈækses/", meaning: "n. 通路；入口；接近", example: "Students can access the library database from home.", forms: "过去分词 accessed · 现在分词 accessing · 第三人称单数 accesses · 复数 accesses · 过去式 accessed", synonyms: "admittance, approach, entree, get at, memory access" },
      { word: "accurate", phonetic: "/ˈækjurət/", meaning: "adj. 正确的；精确的", example: "Please give me an accurate report of the accident.", forms: "", synonyms: "close, correct, dead on target, exact, faithful, hi-fi" },
      { word: "achieve", phonetic: "/əˈtʃiːv/", meaning: "v. 实现；达到", example: "Hard work helped him achieve his goal.", forms: "过去分词 achieved · 现在分词 achieving · 过去式 achieved · 第三人称单数 achieves", synonyms: "accomplish, attain, reach" },
      { word: "adapt", phonetic: "/əˈdæpt/", meaning: "vt. 使适应；改编", example: "It takes time to adapt to a new environment.", forms: "过去分词 adapted · 现在分词 adapting · 过去式 adapted · 第三人称单数 adapts", synonyms: "accommodate, adjust, conform, embrace, espouse, rewrite" },
      { word: "adjust", phonetic: "/əˈdʒʌst/", meaning: "vt. 调整；使适应于；校准", example: "You can adjust the seat to make yourself comfortable.", forms: "过去分词 adjusted · 现在分词 adjusting · 过去式 adjusted · 第三人称单数 adjusts", synonyms: "adapt, align, aline, conform, line up, set" },
      { word: "admire", phonetic: "/ədˈmaiə/", meaning: "vt. 赞美；钦佩；爱慕", example: "I really admire her courage and patience.", forms: "过去式 admired · 过去分词 admired · 现在分词 admiring · 第三人称单数 admires", synonyms: "look up to" },
      { word: "advance", phonetic: "/ədˈvɑːns/", meaning: "n. 前进；进展；行过的路程", example: "We should book the tickets in advance.", forms: "复数 advances · 过去分词 advanced · 过去式 advanced · 现在分词 advancing · 第三人称单数 advances", synonyms: "advanced, advancement, approach, beforehand, betterment, boost" },
      { word: "advantage", phonetic: "/ədˈvɑːntidʒ/", meaning: "n. 优点；便利；好处", example: "Living near the school has a big advantage.", forms: "复数 advantages · 过去分词 advantaged · 现在分词 advantaging · 过去式 advantaged · 第三人称单数 advantages", synonyms: "vantage" },
      { word: "adventure", phonetic: "/ədˈventʃə(r)/", meaning: "n. 冒险；奇遇", example: "They went on an adventure in the mountains.", forms: "复数 adventures · 现在分词 adventuring · 过去式 adventured · 第三人称单数 adventures · 过去分词 adventured", synonyms: "chance, dangerous undertaking, escapade, gamble, hazard, jeopardize" },
      { word: "afford", phonetic: "/əˈfɒːd/", meaning: "vt. 买得起；足以；给予", example: "I can't afford a new car right now.", forms: "过去分词 afforded · 第三人称单数 affords · 过去式 afforded · 现在分词 affording", synonyms: "give, open, yield" },
      { word: "afraid", phonetic: "/əˈfreid/", meaning: "adj. 害怕的；恐怕的；遗憾的", example: "Don't be afraid of making mistakes.", forms: "", synonyms: "concerned, disinclined" },
      { word: "agriculture", phonetic: "/ˈægrikʌltʃə/", meaning: "n. 农业", example: "Agriculture is still important in many countries.", forms: "", synonyms: "agribusiness, agriculture department, department of agriculture, farming, husbandry" },
      { word: "allow", phonetic: "/əˈlau/", meaning: "vt. 允许；同意给予；承认", example: "My parents allow me to stay up late on weekends.", forms: "过去分词 allowed · 现在分词 allowing · 第三人称单数 allows · 过去式 allowed", synonyms: "admit, allow for, appropriate, countenance, earmark, give up" },
      { word: "analyze", phonetic: "/ˈænəlaiz/", meaning: "vt. 分析；细察；分解", example: "Scientists analyze the data to find patterns.", forms: "过去分词 analyzed · 现在分词 analyzing · 过去式 analyzed · 第三人称单数 analyzes", synonyms: "analyse, break down, dissect, examine, psychoanalyse, psychoanalyze" },
      { word: "ancient", phonetic: "/ˈeinʃənt/", meaning: "adj. 古代的；古老的；年老的", example: "We visited an ancient city with a long history.", forms: "复数 ancients", synonyms: "age-old, antique, old, past" },
      { word: "announce", phonetic: "/əˈnauns/", meaning: "vt. 宣布；声称；显示", example: "The school will announce the results next week.", forms: "过去式 announced · 过去分词 announced · 现在分词 announcing · 第三人称单数 announces", synonyms: "annunciate, declare, denote, foretell, harbinger, herald" },
      { word: "annual", phonetic: "/ˈænjuəl/", meaning: "n. 年刊；年报", example: "The company holds an annual meeting every December.", forms: "复数 annuals", synonyms: "one-year, yearbook, yearly" },
      { word: "anxious", phonetic: "/ˈæŋʃəs/", meaning: "adj. 忧虑的；发愁的；渴望的", example: "She felt anxious before the exam.", forms: "", synonyms: "apprehensive, dying, nervous, troubled, uneasy, unquiet" },
      { word: "apologize", phonetic: "/əˈpɒlədʒaiz/", meaning: "vi. 道歉；辩解", example: "You should apologize to him for being late.", forms: "过去式 apologized · 现在分词 apologizing · 第三人称单数 apologizes · 过去分词 apologized", synonyms: "apologise, excuse, justify, rationalize" },
      { word: "appeal", phonetic: "/əˈpiːl/", meaning: "n. 恳求；诉请；上诉", example: "The new policy appeals to young people.", forms: "复数 appeals · 过去式 appealed · 现在分词 appealing · 过去分词 appealed · 第三人称单数 appeals", synonyms: "appealingness, attract, charm, collection, entreaty, ingathering" },
      { word: "apply", phonetic: "/əˈplai/", meaning: "vt. 涂；应用", example: "He plans to apply for a scholarship.", forms: "过去分词 applied · 第三人称单数 applies · 现在分词 applying · 过去式 applied", synonyms: "employ, enforce, give, go for, hold, implement" },
      { word: "appreciate", phonetic: "/əˈpriːʃieit/", meaning: "vt. 赏识；鉴别；为...而感激", example: "I really appreciate your help.", forms: "过去分词 appreciated · 过去式 appreciated · 现在分词 appreciating · 第三人称单数 appreciates", synonyms: "prize, revalue, take account, treasure, value" },
      { word: "approach", phonetic: "/əˈprəutʃ/", meaning: "n. 接近；入门", example: "We need a new approach to solve this problem.", forms: "复数 approaches · 过去式 approached · 现在分词 approaching · 过去分词 approached · 第三人称单数 approaches", synonyms: "access, advance, approach path, approach shot, approaching, attack" },
      { word: "appropriate", phonetic: "/əˈprəupriət/", meaning: "adj. 适当的", example: "Wear appropriate clothes for the interview.", forms: "过去分词 appropriated · 第三人称单数 appropriates · 过去式 appropriated · 现在分词 appropriating", synonyms: "advantageous, allow, apposite, apropos, apt, befitting" },
      { word: "approve", phonetic: "/əˈpruːv/", meaning: "vt. 赞同；核准；为...提供证据", example: "My parents approve of my study plan.", forms: "过去分词 approved · 过去式 approved · 现在分词 approving · 第三人称单数 approves", synonyms: "ok, okay, sanction" },
      { word: "argue", phonetic: "/ˈɑːgju/", meaning: "vi. 提出理由；争论；辩论", example: "The two sides argue about the cost.", forms: "过去分词 argued · 过去式 argued · 第三人称单数 argues · 现在分词 arguing", synonyms: "contend, debate, fence, indicate, reason" },
      { word: "arrange", phonetic: "/əˈreindʒ/", meaning: "v. 安排；排列；达成协议", example: "Let's arrange a meeting for tomorrow morning.", forms: "过去分词 arranged · 现在分词 arranging · 过去式 arranged · 第三人称单数 arranges", synonyms: "bring about, coif, coiffe, coiffure, do, dress" },
      { word: "assume", phonetic: "/əˈsjuːm/", meaning: "vt. 假定；承担；呈现", example: "Don't assume that everyone agrees with you.", forms: "过去分词 assumed · 现在分词 assuming · 过去式 assumed · 第三人称单数 assumes", synonyms: "accept, acquire, adopt, arrogate, bear, don" },
      { word: "attach", phonetic: "/əˈtætʃ/", meaning: "vt. 附上；使依附；使附属", example: "Please attach your photo to the application form.", forms: "过去分词 attached · 现在分词 attaching · 第三人称单数 attaches · 过去式 attached", synonyms: "confiscate, impound, seize, sequester" },
      { word: "attempt", phonetic: "/əˈtempt/", meaning: "n. 尝试；企图", example: "He made an attempt to climb the mountain.", forms: "复数 attempts · 现在分词 attempting · 过去分词 attempted · 过去式 attempted · 第三人称单数 attempts", synonyms: "assay, attack, effort, endeavor, endeavour, essay" },
      { word: "attitude", phonetic: "/ˈætitjuːd/", meaning: "n. 态度；看法；姿势", example: "A positive attitude helps you learn faster.", forms: "复数 attitudes", synonyms: "mental attitude, position, posture" },
      { word: "attract", phonetic: "/əˈtrækt/", meaning: "vt. 吸引；诱惑", example: "The beautiful scenery attracts many tourists.", forms: "过去分词 attracted · 过去式 attracted · 第三人称单数 attracts · 现在分词 attracting", synonyms: "appeal, draw, draw in, fetch, pull, pull in" },
      { word: "audience", phonetic: "/ˈɒːdiəns/", meaning: "n. 听众；观众；读者", example: "The audience clapped loudly at the end of the show.", forms: "复数 audiences", synonyms: "consultation, hearing, interview" },
      { word: "available", phonetic: "/əˈveiləbl/", meaning: "adj. 可利用的；可获得的；有效的", example: "The book is available in the school library.", forms: "", synonyms: "accessible, acquirable, addressable, disposable, easy, for sale" },
      { word: "avoid", phonetic: "/əˈvɒid/", meaning: "vt. 避免；防止；撤消", example: "Try to avoid eating too much sugar.", forms: "过去分词 avoided · 现在分词 avoiding · 过去式 avoided · 第三人称单数 avoids", synonyms: "abstain from, annul, avert, debar, deflect, desist from" },
      { word: "balance", phonetic: "/ˈbæləns/", meaning: "n. 平衡；差额", example: "It is important to balance work and rest.", forms: "过去分词 balanced · 现在分词 balancing · 复数 balances · 第三人称单数 balances · 过去式 balanced", synonyms: "correspondence, counterbalance, counterpoise, counterweight, equaliser, equalizer" },
      { word: "behave", phonetic: "/biˈheiv/", meaning: "vi. 举止端正；行为规矩", example: "The children behaved well at the party.", forms: "现在分词 behaving · 过去式 behaved · 过去分词 behaved · 第三人称单数 behaves", synonyms: "acquit, act, bear, carry, comport, conduct" },
      { word: "belief", phonetic: "/biˈliːf/", meaning: "n. 信念；相信；信仰", example: "She has a strong belief in herself.", forms: "复数 beliefs", synonyms: "dogma, feeling, impression, notion, tenet" },
      { word: "belong", phonetic: "/biˈlɒŋ/", meaning: "vi. 属于；合适", example: "These books belong to the school library.", forms: "现在分词 belonging · 过去式 belonged · 第三人称单数 belongs · 过去分词 belonged", synonyms: "consist, dwell, go, lie, lie in" },
      { word: "benefit", phonetic: "/ˈbenɪfɪt/", meaning: "n. 好处；利益 v. 有益于", example: "Reading brings many benefits.", forms: "复数 benefits · 过去分词 benefited · 第三人称单数 benefits · 过去式 benefited · 现在分词 benefiting", synonyms: "do good, gain, profit, welfare" },
      { word: "brave", phonetic: "/breiv/", meaning: "adj. 勇敢的；美好的；华丽的", example: "The brave firefighter saved the child.", forms: "过去式 braved · 比较级 braver · 最高级 bravest · 现在分词 braving · 过去分词 braved · 第三人称单数 braves · 复数 braves", synonyms: "audacious, bold, brave out, braw, colorful, courageous" },
      { word: "brief", phonetic: "/briːf/", meaning: "n. 摘要；简报", example: "He gave a brief introduction to the topic.", forms: "过去分词 briefed · 复数 briefs · 现在分词 briefing · 最高级 briefest · 比较级 briefer · 过去式 briefed · 第三人称单数 briefs", synonyms: "abbreviated, concise, legal brief, little, short" },
      { word: "brilliant", phonetic: "/ˈbrɪliənt/", meaning: "adj. 灿烂的；杰出的", example: "She had a brilliant idea.", forms: "复数 brilliants", synonyms: "brainy, bright, colorful, colourful, glorious, impressive" },
      { word: "calm", phonetic: "/kɑːm/", meaning: "n. 平稳；风平浪静", example: "Try to stay calm during the interview.", forms: "比较级 calmer · 现在分词 calming · 过去式 calmed · 过去分词 calmed · 第三人称单数 calms", synonyms: "becalm, calm down, calmness, chill out, composed, composure" },
      { word: "cancel", phonetic: "/ˈkænsəl/", meaning: "n. 取消；撤消；盖销(邮票)", example: "We had to cancel the trip because of the rain.", forms: "过去分词 cancelled · 过去式 cancelled · 现在分词 cancelling · 第三人称单数 cancels", synonyms: "call off, delete, invalidate, natural, offset, set off" },
      { word: "capable", phonetic: "/ˈkeipəbl/", meaning: "adj. 有能力的；能的；能干的", example: "She is capable of finishing the task alone.", forms: "", synonyms: "able, adequate, adequate to, competent, confident, equal to" },
      { word: "capture", phonetic: "/ˈkæptʃə/", meaning: "n. 抓取；战利品；捕获之物", example: "The photo captures the beauty of the sunset.", forms: "过去分词 captured · 过去式 captured · 现在分词 capturing · 第三人称单数 captures · 复数 captures", synonyms: "becharm, beguile, bewitch, captivate, catch, charm" },
      { word: "career", phonetic: "/kəˈrɪə(r)/", meaning: "n. 职业；生涯", example: "He started his career as a teacher.", forms: "复数 careers · 过去式 careered · 现在分词 careering · 第三人称单数 careers · 过去分词 careered", synonyms: "calling, life history, vocation" },
      { word: "cause", phonetic: "/kɒːz/", meaning: "n. 原因；目标", example: "Careless driving can cause serious accidents.", forms: "过去分词 caused · 现在分词 causing · 复数 causes · 过去式 caused · 第三人称单数 causes", synonyms: "campaign, case, causa, causal agency, causal agent, crusade" },
      { word: "celebrate", phonetic: "/ˈselibreit/", meaning: "v. 庆祝；祝贺；举行", example: "We celebrate the Spring Festival with our family.", forms: "现在分词 celebrating · 过去式 celebrated · 过去分词 celebrated · 第三人称单数 celebrates", synonyms: "fete, keep, lionize, observe" },
      { word: "certain", phonetic: "/ˈsəːtən/", meaning: "adj. 确定的；某一个的；必然的", example: "I am certain that he will keep his promise.", forms: "", synonyms: "careful, dependable, destined, doomed, fated, foreordained" },
      { word: "challenge", phonetic: "/ˈtʃælɪndʒ/", meaning: "n. 挑战 v. 向……挑战", example: "Learning a new language is a challenge.", forms: "复数 challenges · 过去分词 challenged · 过去式 challenged · 现在分词 challenging · 第三人称单数 challenges", synonyms: "dispute, gainsay, take exception" },
      { word: "character", phonetic: "/ˈkærəktə/", meaning: "n. 个性；字符；人物", example: "Honesty is an important part of a person's character.", forms: "复数 characters · 现在分词 charactering · 过去式 charactered · 第三人称单数 characters · 过去分词 charactered", synonyms: "case, character reference, eccentric, fiber, fibre, fictional character" },
      { word: "choose", phonetic: "/tʃuːz/", meaning: "vt. 选择；宁愿；欲", example: "You can choose any book you like.", forms: "过去分词 chosen · 过去式 chose · 现在分词 choosing · 第三人称单数 chooses", synonyms: "opt for, pick out, prefer, select, take" },
      { word: "claim", phonetic: "/kleim/", meaning: "n. 要求；要求权；断言", example: "He claims that he saw the whole thing.", forms: "过去式 claimed · 复数 claims · 第三人称单数 claims · 过去分词 claimed · 现在分词 claiming", synonyms: "arrogate, call, call for, exact, lay claim, take" },
      { word: "client", phonetic: "/ˈklaiənt/", meaning: "n. 客户；顾客；委托人", example: "The client was satisfied with our service.", forms: "复数 clients", synonyms: "customer, guest, node" },
      { word: "climate", phonetic: "/ˈklaimit/", meaning: "n. 气候；社会趋势；气候区", example: "The climate here is warm and wet all year round.", forms: "复数 climates", synonyms: "clime, mood" },
      { word: "collect", phonetic: "/kəˈlekt/", meaning: "v. 收集；聚集；集中", example: "My brother likes to collect old stamps.", forms: "过去分词 collected · 现在分词 collecting · 过去式 collected · 第三人称单数 collects", synonyms: "accumulate, amass, call for, cod, collate, compile" },
      { word: "combine", phonetic: "/kəmˈbain/", meaning: "v. (使)联合；(使)结合", example: "The course combines theory with practice.", forms: "过去分词 combined · 现在分词 combining · 第三人称单数 combines · 过去式 combined · 复数 combines", synonyms: "aggregate, blend, cartel, coalesce, combination, combining" },
      { word: "comfort", phonetic: "/ˈkʌmfət/", meaning: "n. 舒适；安慰；安慰者", example: "Her kind words brought me great comfort.", forms: "复数 comforts · 过去分词 comforted · 过去式 comforted · 现在分词 comforting · 第三人称单数 comforts", synonyms: "comfortableness, consolation, console, ease, solace, soothe" },
      { word: "command", phonetic: "/kəˈmɑːnd/", meaning: "n. 命令；指挥；控制", example: "The officer gave the command to start the march.", forms: "复数 commands · 过去式 commanded · 过去分词 commanded · 第三人称单数 commands · 现在分词 commanding", synonyms: "bid, bidding, compel, control, dictation, dominate" },
      { word: "communicate", phonetic: "/kəˈmjuːnikeit/", meaning: "vt. 显露；传达；感染", example: "We can communicate with friends online.", forms: "过去分词 communicated · 现在分词 communicating · 第三人称单数 communicates · 过去式 communicated", synonyms: "commune, convey, intercommunicate, pass, pass on, put across" },
      { word: "community", phonetic: "/kəˈmjuːniti/", meaning: "n. 社区；公众；共有", example: "Everyone in the community helped clean the park.", forms: "复数 communities", synonyms: "community of interests, local, profession, public, residential area, residential district" },
      { word: "compare", phonetic: "/kəmˈpєə/", meaning: "vt. 比较；比喻；对照", example: "Compare the two pictures and find the differences.", forms: "过去分词 compared · 现在分词 comparing · 第三人称单数 compares · 过去式 compared", synonyms: "comparability, comparison, equate, equivalence, liken" },
      { word: "compete", phonetic: "/kəmˈpiːt/", meaning: "vi. 竞争；对抗", example: "Thirty students will compete for the prize.", forms: "现在分词 competing · 过去式 competed · 第三人称单数 competes · 过去分词 competed", synonyms: "contend, vie" },
      { word: "complete", phonetic: "/kəmˈpliːt/", meaning: "adj. 完全的；十足的；完成的", example: "Please complete the form before you leave.", forms: "过去分词 completed · 过去式 completed · 现在分词 completing · 第三人称单数 completes", synonyms: "absolute, accomplished, all, all-out, all over, allover" },
      { word: "complex", phonetic: "/kəmˈpleks/", meaning: "n. 综合体；情结；络合物", example: "The problem is more complex than it looks.", forms: "复数 complexes · 过去式 complexed", synonyms: "byzantine, analyzable, building complex, colonial, complicated, composite" },
      { word: "concentrate", phonetic: "/ˈkɒnsəntreit/", meaning: "n. 浓缩；精选", example: "Turn off your phone so you can concentrate on studying.", forms: "过去分词 concentrated · 现在分词 concentrating · 过去式 concentrated · 第三人称单数 concentrates · 复数 concentrates", synonyms: "boil down, center, centralize, centre, condense, contract" },
      { word: "concern", phonetic: "/kənˈsəːn/", meaning: "n. 关心；忧虑", example: "Air pollution is a major concern for the city.", forms: "复数 concerns · 第三人称单数 concerns · 过去式 concerned · 现在分词 concerning · 过去分词 concerned", synonyms: "bear on, business, business concern, business organization, care, come to" },
      { word: "conclude", phonetic: "/kənˈkluːd/", meaning: "vt. 结束；作结论；推断", example: "The study concluded that exercise improves sleep.", forms: "过去式 concluded · 过去分词 concluded · 第三人称单数 concludes · 现在分词 concluding", synonyms: "reason, reason out, resolve" },
      { word: "condition", phonetic: "/kənˈdiʃən/", meaning: "n. 情况；条件", example: "The old house is still in good condition.", forms: "复数 conditions · 过去分词 conditioned · 现在分词 conditioning · 过去式 conditioned · 第三人称单数 conditions", synonyms: "check, circumstance, consideration, discipline, experimental condition, precondition" },
      { word: "conduct", phonetic: "/ˈkɔndʌkt, -dəkt/", meaning: "n. 行为；举动；指导", example: "The teacher asked us to conduct an experiment.", forms: "过去分词 conducted · 现在分词 conducting · 过去式 conducted · 第三人称单数 conducts", synonyms: "acquit, bear, behave, behavior, behaviour, carry" },
      { word: "confirm", phonetic: "/kənˈfəːm/", meaning: "vt. 证实；确定；批准", example: "Please confirm your seat by email.", forms: "过去分词 confirmed · 过去式 confirmed · 第三人称单数 confirms · 现在分词 confirming", synonyms: "affirm, corroborate, reassert, substantiate, support, sustain" },
      { word: "conflict", phonetic: "/ˈkɒnflikt/", meaning: "n. 战斗；冲突；矛盾", example: "They tried to solve the conflict peacefully.", forms: "复数 conflicts · 过去式 conflicted · 现在分词 conflicting · 第三人称单数 conflicts · 过去分词 conflicted", synonyms: "battle, contravene, difference, difference of opinion, dispute, engagement" },
      { word: "confuse", phonetic: "/kənˈfjuːz/", meaning: "vt. 使混乱；使狼狈；使困惑", example: "The similar spellings often confuse learners.", forms: "过去分词 confused · 现在分词 confusing · 第三人称单数 confuses · 过去式 confused", synonyms: "bedevil, befuddle, blur, confound, consternate, discombobulate" },
      { word: "connect", phonetic: "/kəˈnekt/", meaning: "v. 连接；联合；联系", example: "This bridge connects the two villages.", forms: "过去分词 connected · 现在分词 connecting · 第三人称单数 connects · 过去式 connected", synonyms: "associate, get in touch, join, link, plug in, relate" },
      { word: "conscious", phonetic: "/ˈkɒnʃəs/", meaning: "adj. 有意识的；知觉的；觉察的", example: "She was conscious of the danger ahead.", forms: "", synonyms: "alert, intended, self-conscious, semiconscious, sentient, witting" },
      { word: "consider", phonetic: "/kənˈsidŋ/", meaning: "v. 考虑；思考；认为", example: "You should consider your parents' advice.", forms: "过去分词 considered · 现在分词 considering · 过去式 considered · 第三人称单数 considers", synonyms: "believe, conceive, count, deal, debate, deliberate" },
      { word: "consist", phonetic: "/kənˈsist/", meaning: "vi. 组成；存在于；一致", example: "The team consists of five students.", forms: "第三人称单数 consists · 现在分词 consisting · 过去式 consisted · 过去分词 consisted", synonyms: "belong, dwell, lie, lie in" },
      { word: "constant", phonetic: "/ˈkɒnstənt/", meaning: "n. 常数；恒量", example: "The constant noise made it hard to sleep.", forms: "复数 constants", synonyms: "ceaseless, changeless, constant quantity, continual, continuous, faithful" },
      { word: "contain", phonetic: "/kənˈtein/", meaning: "vt. 包含；容纳；控制", example: "This box contains old letters and photos.", forms: "第三人称单数 contains · 现在分词 containing · 过去式 contained · 过去分词 contained", synonyms: "arrest, bear, carry, check, comprise, control" },
      { word: "continue", phonetic: "/kənˈtinjuː/", meaning: "vi. 继续；延续；延长", example: "Let's continue the discussion after lunch.", forms: "过去式 continued · 第三人称单数 continues · 过去分词 continued · 现在分词 continuing", synonyms: "bear on, carry on, go along, go forward, go on, keep" },
      { word: "contribute", phonetic: "/kənˈtribjuːt/", meaning: "vt. 有助于；捐助；投稿", example: "Everyone can contribute to protecting the environment.", forms: "过去分词 contributed · 现在分词 contributing · 过去式 contributed · 第三人称单数 contributes", synonyms: "add, bestow, bring, chip in, conduce, give" },
      { word: "control", phonetic: "/kənˈtrəul/", meaning: "n. 控制；管理；克制", example: "He lost control of the car on the icy road.", forms: "复数 controls · 过去分词 controlled · 现在分词 controlling · 第三人称单数 controls · 过去式 controlled", synonyms: "ascendance, ascendancy, ascendence, ascendency, ascertain, assure" },
      { word: "convince", phonetic: "/kənˈvins/", meaning: "vt. 说服；使相信", example: "She tried to convince me to join the club.", forms: "过去分词 convinced · 过去式 convinced · 现在分词 convincing · 第三人称单数 convinces", synonyms: "convert, turn, win over" },
      { word: "cooperate", phonetic: "/kəuˈɒpəreit/", meaning: "vi. 合作；协力；配合", example: "The two companies agreed to cooperate on the project.", forms: "现在分词 cooperating · 过去式 cooperated · 过去分词 cooperated · 第三人称单数 cooperates", synonyms: "collaborate, get together, join forces" },
      { word: "courage", phonetic: "/ˈkʌridʒ/", meaning: "n. 勇气；胆量", example: "It takes courage to admit your mistakes.", forms: "", synonyms: "bravery, courageousness" },
      { word: "create", phonetic: "/kriːˈeit/", meaning: "vt. 创造；建造；引起", example: "The artist used paper to create a beautiful bird.", forms: "过去分词 created · 现在分词 creating · 第三人称单数 creates · 过去式 created", synonyms: "make, produce" },
      { word: "creative", phonetic: "/kriːˈeitiv/", meaning: "adj. 有创造力的；创作的；产生的", example: "She is a creative writer with many fresh ideas.", forms: "复数 creatives", synonyms: "constructive, fanciful, fictive, generative, imaginative, ingenious" },
      { word: "culture", phonetic: "/ˈkʌltʃə/", meaning: "n. 文化；修养；耕种", example: "Food is an important part of Chinese culture.", forms: "复数 cultures · 过去分词 cultured · 现在分词 culturing", synonyms: "acculturation" },
      { word: "curious", phonetic: "/ˈkjʊəriəs/", meaning: "adj. 好奇的", example: "Children are curious about the world.", forms: "比较级 curiouser", synonyms: "funny, inquisitive, interested, nosey, nosy, odd" },
      { word: "damage", phonetic: "/ˈdæmidʒ/", meaning: "n. 损害；伤害", example: "The storm caused serious damage to the crops.", forms: "复数 damages · 过去分词 damaged · 现在分词 damaging · 过去式 damaged · 第三人称单数 damages", synonyms: "equipment casualty, harm, hurt, impairment, legal injury, price" },
      { word: "debate", phonetic: "/diˈbeit/", meaning: "n. 辩论；讨论", example: "We had a debate about online learning.", forms: "复数 debates · 过去分词 debated · 现在分词 debating · 过去式 debated · 第三人称单数 debates", synonyms: "argue, argument, consider, contend, deliberate, disputation" },
      { word: "decide", phonetic: "/diˈsaid/", meaning: "v. 决定；判决", example: "They decided to go hiking this weekend.", forms: "过去式 decided · 过去分词 decided · 现在分词 deciding · 第三人称单数 decides", synonyms: "determine, resolve, settle" },
      { word: "declare", phonetic: "/diˈklєə/", meaning: "v. 宣布；声明；申报", example: "The government declared the area a national park.", forms: "过去式 declared · 过去分词 declared · 现在分词 declaring · 第三人称单数 declares", synonyms: "adjudge, announce, break, bring out, disclose, discover" },
      { word: "decrease", phonetic: "/ˈdiːkriːs/", meaning: "n. 减少；减少量", example: "The number of smokers has decreased in recent years.", forms: "过去分词 decreased · 第三人称单数 decreases · 过去式 decreased · 现在分词 decreasing · 复数 decreases", synonyms: "decrement, diminish, diminution, drop-off, fall, lessen" },
      { word: "define", phonetic: "/diˈfain/", meaning: "vt. 定义；规定；使明确", example: "It is hard to define happiness in one sentence.", forms: "过去分词 defined · 现在分词 defining · 过去式 defined · 第三人称单数 defines", synonyms: "delimit, delimitate, delineate, specify" },
      { word: "degree", phonetic: "/diˈgriː/", meaning: "n. 程度；度数；学位", example: "She received her degree from a famous university.", forms: "复数 degrees", synonyms: "academic degree, arcdegree, grade, level, point, stage" },
      { word: "delight", phonetic: "/dɪˈlaɪt/", meaning: "n. 高兴；愉快 v. 使高兴", example: "The news filled her with delight.", forms: "复数 delights · 过去式 delighted · 现在分词 delighting · 过去分词 delighted · 第三人称单数 delights", synonyms: "delectation, enchant, enjoy, enrapture, enthral, enthrall" },
      { word: "demand", phonetic: "/diˈmɑːnd/", meaning: "n. 要求；需求；需要", example: "The demand for clean energy is growing.", forms: "复数 demands · 过去式 demanded · 现在分词 demanding · 过去分词 demanded · 第三人称单数 demands", synonyms: "ask, call for, exact, involve, necessitate, need" },
      { word: "describe", phonetic: "/diˈskraib/", meaning: "vt. 描述；描绘；画", example: "Can you describe what happened that night?", forms: "过去分词 described · 过去式 described · 第三人称单数 describes · 现在分词 describing", synonyms: "delineate, depict, discover, distinguish, draw, identify" },
      { word: "deserve", phonetic: "/diˈzəːv/", meaning: "vt. 该得到；值得", example: "You deserve a rest after all that work.", forms: "第三人称单数 deserves · 过去式 deserved · 过去分词 deserved · 现在分词 deserving", synonyms: "merit, rate" },
      { word: "design", phonetic: "/diˈzain/", meaning: "n. 设计；图样；方案", example: "The building was designed by a young architect.", forms: "过去分词 designed · 复数 designs · 过去式 designed · 现在分词 designing · 第三人称单数 designs", synonyms: "aim, blueprint, conception, contrive, designing, excogitation" },
      { word: "desire", phonetic: "/diˈzaiə/", meaning: "n. 欲望；要求", example: "He has a strong desire to travel the world.", forms: "复数 desires · 过去分词 desired · 过去式 desired · 第三人称单数 desires · 现在分词 desiring", synonyms: "hope, trust, want" },
      { word: "despite", phonetic: "/diˈspait/", meaning: "n. 轻视；憎恨", example: "Despite the rain, they continued the game.", forms: "", synonyms: "in spite of, maugre" },
      { word: "determine", phonetic: "/dɪˈtɜːmɪn/", meaning: "v. 决定；确定；下定决心", example: "She was determined to finish the race.", forms: "过去分词 determined · 现在分词 determining · 第三人称单数 determines · 过去式 determined", synonyms: "ascertain, check, decide, find, find out, fix" },
      { word: "develop", phonetic: "/diˈveləp/", meaning: "vt. 发展；使发达；进步", example: "Reading helps develop your imagination.", forms: "过去分词 developed · 现在分词 developing · 过去式 developed · 第三人称单数 develops", synonyms: "acquire, arise, break, civilize, educate, evolve" },
      { word: "differ", phonetic: "/ˈdifə/", meaning: "vi. 不一致；不同", example: "The two answers differ in the last step.", forms: "第三人称单数 differs · 过去式 differed · 现在分词 differing · 过去分词 differed", synonyms: "disagree, take issue" },
      { word: "direct", phonetic: "/diˈrekt/", meaning: "adj. 直接的；坦白的", example: "There is a direct train to the airport.", forms: "过去分词 directed · 现在分词 directing · 过去式 directed · 第三人称单数 directs", synonyms: "absolute, address, aim, bluff, blunt, calculate" },
      { word: "discover", phonetic: "/disˈkʌvə/", meaning: "vt. 发现；找到；暴露", example: "Scientists discovered a new kind of insect.", forms: "过去式 discovered · 过去分词 discovered · 现在分词 discovering · 第三人称单数 discovers", synonyms: "break, bring out, chance on, chance upon, come across, come upon" },
      { word: "discuss", phonetic: "/disˈkʌs/", meaning: "vt. 讨论；论述", example: "Let's discuss the problem after class.", forms: "过去分词 discussed · 现在分词 discussing · 过去式 discussed · 第三人称单数 discusses", synonyms: "discourse, talk about, talk over" },
      { word: "display", phonetic: "/disˈplei/", meaning: "n. 显示；陈列；炫耀", example: "The museum displays ancient Chinese art.", forms: "过去分词 displayed · 复数 displays · 现在分词 displaying · 第三人称单数 displays · 过去式 displayed", synonyms: "exhibit, expose, presentation, reveal, show, showing" },
      { word: "distance", phonetic: "/ˈdistəns/", meaning: "n. 距离；远方；遥远", example: "The school is within walking distance of my home.", forms: "复数 distances · 现在分词 distancing · 过去分词 distanced · 过去式 distanced · 第三人称单数 distances", synonyms: "aloofness, length, outdistance, outstrip, space" },
      { word: "divide", phonetic: "/diˈvaid/", meaning: "vi. 分开；分配；分裂", example: "Please divide the cake into eight equal pieces.", forms: "过去分词 divided · 现在分词 dividing · 过去式 divided · 第三人称单数 divides · 复数 divides", synonyms: "carve up, dissever, disunite, fraction, part, separate" },
      { word: "doubt", phonetic: "/daut/", meaning: "n. 怀疑；疑惑", example: "I have no doubt that she will succeed.", forms: "复数 doubts · 过去式 doubted · 过去分词 doubted · 现在分词 doubting · 第三人称单数 doubts", synonyms: "distrust, doubtfulness, dubiety, dubiousness, incertitude, question" },
      { word: "efficient", phonetic: "/ɪˈfɪʃnt/", meaning: "adj. 高效的；有效率的", example: "The new method is more efficient.", forms: "", synonyms: "businesslike, competent, economic, economical, effective, expeditious" },
      { word: "effort", phonetic: "/ˈefət/", meaning: "n. 努力；成就", example: "Your effort will pay off in the end.", forms: "复数 efforts", synonyms: "attempt, campaign, cause, crusade, deed, drive" },
      { word: "elegant", phonetic: "/ˈelɪɡənt/", meaning: "adj. 优雅的；文雅的", example: "She wore an elegant dress.", forms: "", synonyms: "bijou, courtly, dandified, dandyish, de luxe, deluxe" },
      { word: "embrace", phonetic: "/ɪmˈbreɪs/", meaning: "v. 拥抱；欣然接受", example: "We should embrace new technology.", forms: "现在分词 embracing · 过去式 embraced · 第三人称单数 embraces · 过去分词 embraced · 复数 embraces", synonyms: "adapt, bosom, comprehend, cover, embracing, encompass" },
      { word: "emotion", phonetic: "/iˈməuʃən/", meaning: "n. 情绪；激动；强烈的情感", example: "Music can express strong emotion.", forms: "复数 emotions", synonyms: "affect, feeling" },
      { word: "employ", phonetic: "/imˈplɒi/", meaning: "n. 雇用", example: "The factory employs more than 500 workers.", forms: "过去分词 employed · 第三人称单数 employs · 过去式 employed · 现在分词 employing", synonyms: "apply, employment, engage, hire, use, utilise" },
      { word: "enable", phonetic: "/iˈneibl/", meaning: "vt. 使能够", example: "The new tool enables us to work faster.", forms: "第三人称单数 enables · 过去式 enabled · 现在分词 enabling · 过去分词 enabled", synonyms: "activate, turn on, allow, authorize, let, permit" },
      { word: "encourage", phonetic: "/ɪnˈkʌrɪdʒ/", meaning: "v. 鼓励；促进", example: "My parents encourage me to read more.", forms: "过去分词 encouraged · 过去式 encouraged · 第三人称单数 encourages · 现在分词 encouraging", synonyms: "advance, boost, further, promote" },
      { word: "energy", phonetic: "/ˈenədʒi/", meaning: "n. 精力；精神；活力", example: "Solar energy is clean and renewable.", forms: "复数 energies", synonyms: "department of energy, energy department, get-up-and-go, push, vigor, vigour" },
      { word: "engage", phonetic: "/inˈgeidʒ/", meaning: "vi. 答应；从事；交战", example: "He strongly engaged the audience in his speech.", forms: "过去分词 engaged · 过去式 engaged · 现在分词 engaging · 第三人称单数 engages", synonyms: "absorb, affiance, betroth, charter, employ, engross" },
      { word: "enough", phonetic: "/iˈnʌf/", meaning: "n. 充足；够；很多", example: "We don't have enough time to finish the project.", forms: "", synonyms: "adequate, decent, plenty, sufficiency, sufficient" },
      { word: "ensure", phonetic: "/inˈʃuə/", meaning: "vt. 确定；保证；担保", example: "Please ensure that the door is locked.", forms: "现在分词 ensuring · 第三人称单数 ensures · 过去式 ensured · 过去分词 ensured", synonyms: "ascertain, assure, check, control, guarantee, insure" },
      { word: "environment", phonetic: "/inˈvairənmənt/", meaning: "n. 环境；外界；围绕", example: "We should protect the environment for future generations.", forms: "复数 environments", synonyms: "environs, surround, surroundings" },
      { word: "equal", phonetic: "/ˈiːkwəl/", meaning: "n. 对手；匹敌；同辈", example: "Everyone should have equal opportunities in education.", forms: "第三人称单数 equals · 复数 equals · 过去分词 equalled · 过去式 equalled · 现在分词 equalling", synonyms: "balanced, be, close, coequal, compeer, coordinate" },
      { word: "escape", phonetic: "/iˈskeip/", meaning: "n. 逃亡；避难设备；逃跑", example: "The bird escaped from the cage.", forms: "过去式 escaped · 过去分词 escaped · 现在分词 escaping · 第三人称单数 escapes · 复数 escapes", synonyms: "break loose, dodging, elude, escape cock, escape valve, escapism" },
      { word: "essential", phonetic: "/ɪˈsenʃl/", meaning: "adj. 必要的；本质的", example: "Water is essential for life.", forms: "复数 essentials", synonyms: "all-important, all important, basal, basic, biogenic, constitutional" },
      { word: "establish", phonetic: "/iˈstæbliʃ/", meaning: "vt. 建立；确立；制定", example: "The club was established in 1998.", forms: "过去分词 established · 现在分词 establishing · 过去式 established · 第三人称单数 establishes", synonyms: "base, build, constitute, demonstrate, found, give" },
      { word: "estimate", phonetic: "/ˈestimeit/", meaning: "n. 估计；判断", example: "Experts estimate that the work will take two weeks.", forms: "过去分词 estimated · 复数 estimates · 过去式 estimated · 第三人称单数 estimates · 现在分词 estimating", synonyms: "appraisal, approximate, approximation, calculate, count on, estimation" },
      { word: "event", phonetic: "/iˈvent/", meaning: "n. 事件；结果；事情的进程", example: "The sports event attracted thousands of people.", forms: "复数 events", synonyms: "case" },
      { word: "evidence", phonetic: "/ˈevidəns/", meaning: "n. 根据；证据；迹象", example: "There is no evidence that he broke the window.", forms: "过去分词 evidenced · 复数 evidences · 现在分词 evidencing · 过去式 evidenced · 第三人称单数 evidences", synonyms: "ascertain, attest, bear witness, certify, demonstrate, grounds" },
      { word: "exact", phonetic: "/igˈzækt/", meaning: "adj. 精确的；准确的；精密的", example: "Can you tell me the exact time of the meeting?", forms: "过去分词 exacted · 过去式 exacted · 第三人称单数 exacts · 现在分词 exacting", synonyms: "accurate, call for, claim, correct, demand, direct" },
      { word: "examine", phonetic: "/igˈzæmin/", meaning: "v. 检查；调查；考试", example: "The doctor examined the patient carefully.", forms: "过去分词 examined · 现在分词 examining · 过去式 examined · 第三人称单数 examines", synonyms: "analyse, analyze, essay, probe, prove, study" },
      { word: "exist", phonetic: "/igˈzist/", meaning: "vi. 存在；生存；发生", example: "Such a custom still exists in some villages.", forms: "第三人称单数 exists · 过去式 existed · 过去分词 existed · 现在分词 existing", synonyms: "be, live, subsist, survive" },
      { word: "expand", phonetic: "/ikˈspænd/", meaning: "vt. 使膨胀；详述；扩张", example: "The company plans to expand its business overseas.", forms: "过去分词 expanded · 现在分词 expanding · 第三人称单数 expands · 过去式 expanded", synonyms: "amplify, blow up, boom, dilate, elaborate, enlarge" },
      { word: "expect", phonetic: "/iksˈpekt/", meaning: "vt. 预期；盼望；期待", example: "We expect the train to arrive at six.", forms: "过去分词 expected · 现在分词 expecting · 过去式 expected · 第三人称单数 expects", synonyms: "anticipate, ask, await, bear, carry, gestate" },
      { word: "experience", phonetic: "/ikˈspiəriəns/", meaning: "n. 经历；经验；体验", example: "The trip gave me a new experience of village life.", forms: "复数 experiences · 过去分词 experienced · 现在分词 experiencing · 过去式 experienced · 第三人称单数 experiences", synonyms: "feel, get, go through, have, know, live" },
      { word: "expert", phonetic: "/ˈekspəːt/", meaning: "n. 专家；行家", example: "She is an expert in computer science.", forms: "复数 experts", synonyms: "adept, good, practiced, professional, proficient, skilful" },
      { word: "explore", phonetic: "/ɪkˈsplɔː(r)/", meaning: "v. 探索；探究", example: "We explored the old town on foot.", forms: "现在分词 exploring · 过去分词 explored · 第三人称单数 explores · 过去式 explored", synonyms: "research, search" },
      { word: "express", phonetic: "/ikˈspres/", meaning: "n. 快车；快递；专使", example: "Words cannot express how grateful I am.", forms: "过去分词 expressed · 现在分词 expressing · 过去式 expressed · 第三人称单数 expresses", synonyms: "carry, convey, evince, explicit, express bus, express mail" },
      { word: "extend", phonetic: "/ikˈstend/", meaning: "v. 扩充；延伸；伸展", example: "They plan to extend the library opening hours.", forms: "过去分词 extended · 现在分词 extending · 第三人称单数 extends · 过去式 extended", synonyms: "broaden, carry, cover, draw out, expand, gallop" },
      { word: "familiar", phonetic: "/fəˈmiljə/", meaning: "adj. 熟悉的；常见的；亲密的", example: "I am familiar with this song.", forms: "复数 familiars", synonyms: "associate, casual, close, common, companion, comrade" },
      { word: "famous", phonetic: "/ˈfeiməs/", meaning: "adj. 出名的；极好的", example: "The city is famous for its beautiful gardens.", forms: "", synonyms: "celebrated, famed, far-famed, illustrious, known, notable" },
      { word: "favor", phonetic: "/ˈfeivə/", meaning: "n. 好意；喜爱", example: "Could you do me a favor and open the window?", forms: "第三人称单数 favors · 复数 favors · 现在分词 favoring · 过去式 favored · 过去分词 favored", synonyms: "favour, grace, honor, honour, party favor, prefer" },
      { word: "feature", phonetic: "/ˈfiːtʃə/", meaning: "n. 面孔的一部分(如眼、口等)；特征；容貌", example: "The main feature of the phone is its long battery life.", forms: "复数 features · 现在分词 featuring · 第三人称单数 features · 过去分词 featured · 过去式 featured", synonyms: "boast, characteristic, feature article, feature film, have, lineament" },
      { word: "figure", phonetic: "/ˈfigə/", meaning: "n. 数字；价格；图形", example: "The figure in the picture looks like my teacher.", forms: "复数 figures · 过去式 figured · 过去分词 figured · 第三人称单数 figures · 现在分词 figuring", synonyms: "anatomy, bod, build, calculate, chassis, cipher" },
      { word: "finance", phonetic: "/faiˈnæns/", meaning: "n. 财政；财务", example: "He studies finance at the university.", forms: "过去分词 financed · 复数 finances · 现在分词 financing · 过去式 financed · 第三人称单数 finances", synonyms: "fund" },
      { word: "flexible", phonetic: "/ˈfleksəbl/", meaning: "adj. 易曲的；灵活的；柔顺的", example: "My working hours are flexible.", forms: "", synonyms: "adaptable, bendable, compromising, conciliatory, double-jointed, elastic" },
      { word: "focus", phonetic: "/ˈfəʊkəs/", meaning: "n. 焦点 v. 集中", example: "Please focus on your studies.", forms: "过去分词 focused · 现在分词 focusing · 第三人称单数 focuses · 过去式 focused · 复数 foci", synonyms: "center, centering, centre, concenter, concentrate, focal point" },
      { word: "force", phonetic: "/fɒːs/", meaning: "n. 力量；武力；势力", example: "The wind was so strong that it forced us to stay inside.", forms: "复数 forces · 过去分词 forced · 过去式 forced · 现在分词 forcing · 第三人称单数 forces", synonyms: "coerce, draw, drive, effect, forcefulness, impel" },
      { word: "forget", phonetic: "/fəˈget/", meaning: "vt. 忘记；忽略；忘", example: "Don't forget to bring your dictionary.", forms: "过去分词 forgotten · 过去式 forgot · 现在分词 forgetting · 第三人称单数 forgets", synonyms: "blank out, block, bury, draw a blank, leave" },
      { word: "fortune", phonetic: "/ˈfɒːtʃən/", meaning: "n. 财富；运气；兴隆", example: "He made a fortune by selling tea.", forms: "复数 fortunes", synonyms: "chance, circumstances, destiny, fate, hazard, lot" },
      { word: "freedom", phonetic: "/ˈfriːdəm/", meaning: "n. 自由；坦率；特权", example: "Birds enjoy the freedom of the sky.", forms: "复数 freedoms", synonyms: "exemption" },
      { word: "frequent", phonetic: "/ˈfriːkwənt/", meaning: "adj. 时常发生的；频繁的；快速的", example: "Frequent practice makes perfect.", forms: "过去分词 frequented · 过去式 frequented · 现在分词 frequenting · 第三人称单数 frequents", synonyms: "buy at, common, patronize, predominant, prevailing, regular" },
      { word: "function", phonetic: "/ˈfʌŋkʃən/", meaning: "n. 官能；职务；功能", example: "The main function of the heart is to pump blood.", forms: "复数 functions · 现在分词 functioning · 过去式 functioned · 第三人称单数 functions · 过去分词 functioned", synonyms: "go, mathematical function, office, officiate, operate, part" },
      { word: "gain", phonetic: "/gein/", meaning: "n. 增益；获得；利润", example: "You will gain a lot from reading this book.", forms: "过去分词 gained · 复数 gains · 过去式 gained · 现在分词 gaining · 第三人称单数 gains", synonyms: "addition, advance, amplification, arrive at, attain, benefit" },
      { word: "gather", phonetic: "/ˈgæðə/", meaning: "n. 集合；聚集", example: "The students gathered in the hall for the lecture.", forms: "过去分词 gathered · 过去式 gathered · 现在分词 gathering · 第三人称单数 gathers", synonyms: "accumulate, amass, assemble, collect, conglomerate, congregate" },
      { word: "general", phonetic: "/ˈdʒenərəl/", meaning: "n. 一般；将军；大体", example: "In general, the plan is practical.", forms: "复数 generals", synonyms: "all-purpose, broad, common, comprehensive, cosmopolitan, ecumenical" },
      { word: "generous", phonetic: "/ˈdʒenərəs/", meaning: "adj. 慷慨的；大方的", example: "He is generous with his time.", forms: "", synonyms: "ample, benevolent, big, bighearted, bounteous, bountiful" },
      { word: "genuine", phonetic: "/ˈdʒenjuɪn/", meaning: "adj. 真正的；真诚的", example: "She showed genuine interest in the topic.", forms: "", synonyms: "actual, attested, authentic, authenticated, bona fide, documented" },
      { word: "goal", phonetic: "/gəul/", meaning: "n. 目标；终点；得分", example: "My goal this term is to improve my English.", forms: "复数 goals", synonyms: "destination, end" },
      { word: "gradual", phonetic: "/ˈgrædʒuəl/", meaning: "adj. 逐渐的；渐增的", example: "There has been a gradual change in the weather.", forms: "", synonyms: "bit-by-bit, easy, gentle, gradational, gradatory, graduated" },
      { word: "grant", phonetic: "/grænt/", meaning: "n. 授予；授予物；允许", example: "The school granted him a scholarship.", forms: "过去分词 granted · 复数 grants · 过去式 granted · 现在分词 granting · 第三人称单数 grants", synonyms: "accord, allot, allow, assignment, award, cede" },
      { word: "guard", phonetic: "/gɑːd/", meaning: "n. 守卫者；警戒；护卫队", example: "The guard at the gate checked our tickets.", forms: "复数 guards · 过去分词 guarded · 现在分词 guarding · 第三人称单数 guards · 过去式 guarded", synonyms: "bodyguard, defend, guard duty, hold, safety, sentry duty" },
      { word: "habit", phonetic: "/ˈhæbit/", meaning: "n. 习惯；嗜好；习性", example: "Reading before bed is a good habit.", forms: "复数 habits · 现在分词 habiting · 过去式 habited · 第三人称单数 habits · 过去分词 habited", synonyms: "drug abuse, substance abuse, use, wont" },
      { word: "handle", phonetic: "/hændl/", meaning: "n. 柄；把手；把柄", example: "She knows how to handle difficult problems.", forms: "过去分词 handled · 现在分词 handling · 过去式 handled · 复数 handles · 第三人称单数 handles", synonyms: "address, care, cover, deal, do by, grip" },
      { word: "harmony", phonetic: "/ˈhɑːməni/", meaning: "n. 和谐；融洽", example: "The family lives in harmony.", forms: "复数 harmonies", synonyms: "concord, concordance, condordance, harmoniousness, musical harmony" },
      { word: "hesitate", phonetic: "/ˈheziteit/", meaning: "vi. 犹豫；迟疑；踌躇", example: "Don't hesitate to ask me if you have questions.", forms: "过去式 hesitated · 现在分词 hesitating · 第三人称单数 hesitates · 过去分词 hesitated", synonyms: "pause, swiver, waver" },
      { word: "honest", phonetic: "/ˈɒnist/", meaning: "adj. 诚实的；坦直的；可靠的", example: "He is an honest man who never tells lies.", forms: "", synonyms: "artless, dependable, downright, guileless, honorable, open" },
      { word: "honor", phonetic: "/ˈɒnə/", meaning: "n. 荣誉；头衔；信用", example: "It is a great honor to speak at the ceremony.", forms: "复数 honors · 现在分词 honoring · 过去式 honored · 第三人称单数 honors · 过去分词 honored", synonyms: "abide by, accolade, award, favor, favour, grace" },
      { word: "humor", phonetic: "/ˈhjuːmə/", meaning: "n. 幽默；诙谐；心情", example: "He has a good sense of humor.", forms: "第三人称单数 humors · 复数 humors · 现在分词 humoring · 过去式 humored · 过去分词 humored", synonyms: "humour, mood, sense of humor, sense of humour, temper, wit" },
      { word: "identify", phonetic: "/aiˈdentifai/", meaning: "vt. 识别；认为...等同于；确定", example: "Police were able to identify the man from the photo.", forms: "过去分词 identified · 现在分词 identifying · 第三人称单数 identifies · 过去式 identified", synonyms: "describe, discover, distinguish, key, key out, name" },
      { word: "ignore", phonetic: "/igˈnɒː/", meaning: "vt. 不理睬；忽视；驳回", example: "You shouldn't ignore the teacher's advice.", forms: "过去分词 ignored · 现在分词 ignoring · 过去式 ignored · 第三人称单数 ignores", synonyms: "brush aside, brush off, cold-shoulder, cut, discount, dismiss" },
      { word: "imagine", phonetic: "/iˈmædʒin/", meaning: "vt. 想像；设想；猜测", example: "Imagine what life would be like without the internet.", forms: "过去分词 imagined · 过去式 imagined · 现在分词 imagining · 第三人称单数 imagines", synonyms: "conceive of, envisage, guess, ideate, reckon, suppose" },
      { word: "impact", phonetic: "/ˈimpækt/", meaning: "n. 冲击；冲突；影响", example: "The internet has a great impact on our daily life.", forms: "复数 impacts · 过去式 impacted · 过去分词 impacted · 现在分词 impacting · 第三人称单数 impacts", synonyms: "affect, bear on, bear upon, encroachment, impingement, shock" },
      { word: "imply", phonetic: "/imˈplai/", meaning: "vt. 暗示；意味", example: "Her silence seemed to imply that she disagreed.", forms: "第三人称单数 implies · 过去分词 implied · 现在分词 implying · 过去式 implied", synonyms: "connote, entail, incriminate, inculpate, involve, mean" },
      { word: "improve", phonetic: "/ɪmˈpruːv/", meaning: "v. 改善；提高", example: "Practice will improve your writing.", forms: "过去分词 improved · 现在分词 improving · 第三人称单数 improves · 过去式 improved", synonyms: "ameliorate, amend, better, meliorate" },
      { word: "inspire", phonetic: "/ɪnˈspaɪə(r)/", meaning: "v. 激励；启发", example: "His story inspired many young people.", forms: "过去分词 inspired · 过去式 inspired · 第三人称单数 inspires · 现在分词 inspiring", synonyms: "animate, barrack, cheer, enliven, exalt, exhort" },
      { word: "journey", phonetic: "/ˈdʒɜːni/", meaning: "n. 旅行；旅程", example: "The journey to the village took three hours.", forms: "复数 journeys · 过去式 journeyed · 现在分词 journeying · 过去分词 journeyed · 第三人称单数 journeys", synonyms: "journeying, travel" },
      { word: "knowledge", phonetic: "/ˈnɒlɪdʒ/", meaning: "n. 知识；学问", example: "Knowledge is power.", forms: "复数 knowledges", synonyms: "cognition" },
      { word: "maintain", phonetic: "/meɪnˈteɪn/", meaning: "v. 维持；保养", example: "It is important to maintain a healthy lifestyle.", forms: "过去分词 maintained · 现在分词 maintaining · 过去式 maintained · 第三人称单数 maintains", synonyms: "assert, asseverate, defend, exert, hold, keep" },
      { word: "opportunity", phonetic: "/ˌɒpəˈtjuːnəti/", meaning: "n. 机会；时机", example: "Don't miss this opportunity.", forms: "复数 opportunities", synonyms: "chance" },
      { word: "patience", phonetic: "/ˈpeɪʃns/", meaning: "n. 耐心", example: "Teaching children requires patience.", forms: "", synonyms: "forbearance, longanimity, solitaire" },
      { word: "perspective", phonetic: "/pəˈspektɪv/", meaning: "n. 观点；视角", example: "Try to see it from her perspective.", forms: "复数 perspectives", synonyms: "linear perspective, position, view" },
      { word: "quality", phonetic: "/ˈkwɒləti/", meaning: "n. 质量；品质", example: "We should value quality over quantity.", forms: "复数 qualities", synonyms: "caliber, calibre, character, choice, fine, lineament" },
      { word: "remarkable", phonetic: "/rɪˈmɑːkəbl/", meaning: "adj. 非凡的；显著的", example: "She made remarkable progress this term.", forms: "", synonyms: "extraordinary, important, noteworthy, significant, singular" },
      { word: "resilient", phonetic: "/rɪˈzɪliənt/", meaning: "adj. 有韧性的；能迅速恢复的", example: "Children are often more resilient than adults.", forms: "", synonyms: "bouncy, elastic, live, lively, spirited, springy" },
      { word: "sincere", phonetic: "/sɪnˈsɪə(r)/", meaning: "adj. 真诚的", example: "Please accept my sincere thanks.", forms: "最高级 sincerest · 比较级 sincerer", synonyms: "bona fide, cordial, dear, devout, earnest, fervent" },
      { word: "strategy", phonetic: "/ˈstrætədʒi/", meaning: "n. 策略；战略", example: "We need a new strategy for the exam.", forms: "复数 strategies", synonyms: "scheme" },
      { word: "tradition", phonetic: "/trəˈdɪʃn/", meaning: "n. 传统", example: "The festival is an old tradition.", forms: "复数 traditions", synonyms: "custom" },
      { word: "valuable", phonetic: "/ˈvæljuəbl/", meaning: "adj. 有价值的；贵重的", example: "This experience was very valuable to me.", forms: "", synonyms: "important, invaluable, of import, of value, precious, priceless" },
      { word: "wander", phonetic: "/ˈwɒndə(r)/", meaning: "v. 漫步；徘徊", example: "We wandered through the quiet streets.", forms: "现在分词 wandering · 过去式 wandered · 过去分词 wandered · 第三人称单数 wanders", synonyms: "betray, cast, cheat, cheat on, cuckold, digress" },
      { word: "wisdom", phonetic: "/ˈwɪzdəm/", meaning: "n. 智慧", example: "With age comes wisdom.", forms: "复数 wisdoms", synonyms: "sapience, soundness, wiseness" }
    ]
  };

  // src/srs.js
  var DAY_MS = 24 * 60 * 60 * 1e3;
  var MIN_RETRY_MS = 10 * 60 * 1e3;
  var EASE_DEFAULT = 2.5;
  var EASE_MIN = 1.3;
  var EASE_MAX = 2.9;
  var LADDER = [1, 3, 7, 16, 35];
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  function endOfDay(ts) {
    return startOfDay(ts) + DAY_MS - 1;
  }
  function dayStr(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function clampEase(e) {
    if (!Number.isFinite(e)) return EASE_DEFAULT;
    return Math.min(EASE_MAX, Math.max(EASE_MIN, e));
  }
  function newProgress() {
    return {
      due: null,
      interval: 0,
      ease: EASE_DEFAULT,
      reps: 0,
      lapses: 0,
      lastReviewAt: null,
      graduated: false,
      answered: 0,
      easy: false
    };
  }
  function applyAnswer(prev, action, now) {
    const p = { ...newProgress(), ...prev || {} };
    p.answered = (p.answered || 0) + 1;
    p.lastReviewAt = now;
    p.ease = clampEase(p.ease);
    if (action === "easy") {
      p.graduated = false;
      p.easy = true;
      p.ease = clampEase((p.ease || EASE_DEFAULT) + 0.3);
      const reps2 = (p.reps || 0) + 1;
      let interval2;
      if (reps2 < LADDER.length) {
        interval2 = LADDER[reps2];
      } else {
        const base = p.interval && p.interval > 0 ? p.interval : LADDER[LADDER.length - 1];
        interval2 = Math.max(base + 1, Math.round(base * p.ease));
      }
      interval2 = Math.min(interval2, 3650);
      p.reps = reps2;
      p.interval = interval2;
      p.due = startOfDay(now) + interval2 * DAY_MS;
      return p;
    }
    if (action === "unknown") {
      p.easy = false;
      p.interval = 0;
      p.reps = 0;
      p.lapses = (p.lapses || 0) + 1;
      p.ease = clampEase(p.ease - 0.2);
      p.due = now + MIN_RETRY_MS;
      p.graduated = false;
      return p;
    }
    p.graduated = false;
    const reps = (p.reps || 0) + 1;
    let interval;
    if (reps <= LADDER.length) {
      interval = LADDER[reps - 1];
    } else {
      const base = p.interval && p.interval > 0 ? p.interval : LADDER[LADDER.length - 1];
      interval = Math.max(base + 1, Math.round(base * p.ease));
    }
    interval = Math.min(interval, 3650);
    p.reps = reps;
    p.interval = interval;
    p.due = startOfDay(now) + interval * DAY_MS;
    return p;
  }
  function wordStatus(progress) {
    if (!progress || !progress.answered) return "new";
    if (progress.graduated || (progress.interval || 0) >= 21) return "mastered";
    return "learning";
  }

  // src/queue.js
  var LIMIT_UNLIMITED = Infinity;
  function freshToday(date) {
    return {
      date,
      queue: [],
      parked: [],
      totalReview: 0,
      totalNew: 0,
      doneReview: 0,
      doneNew: 0,
      seconds: 0,
      studied: [],
      seq: 1,
      extraRound: false,
      summaryGroup: null,
      // 重新开始今日学习用的快照：第一次作答前的单词进度与累计统计
      progressBefore: {},
      statsBefore: null
    };
  }
  function ensureToday(state2, now) {
    const ds = dayStr(now);
    if (!state2.today || state2.today.date !== ds) {
      state2.today = freshToday(ds);
    }
    const t = state2.today;
    t.parked = Array.isArray(t.parked) ? t.parked : [];
    t.queue = Array.isArray(t.queue) ? t.queue : [];
    t.studied = Array.isArray(t.studied) ? t.studied : [];
    t.totalReview = t.totalReview || 0;
    t.totalNew = t.totalNew || 0;
    t.doneReview = t.doneReview || 0;
    t.doneNew = t.doneNew || 0;
    t.seconds = t.seconds || 0;
    t.seq = t.seq || 1;
    t.summaryGroup = Number.isFinite(t.summaryGroup) ? t.summaryGroup : null;
    if (!t.progressBefore || typeof t.progressBefore !== "object" || Array.isArray(t.progressBefore)) {
      t.progressBefore = {};
    }
    if (!t.statsBefore || typeof t.statsBefore !== "object") t.statsBefore = null;
    return t;
  }
  function makeItem(today, fields) {
    return {
      qid: today.seq++,
      wordId: fields.wordId,
      type: fields.type,
      retry: !!fields.retry,
      verify: !!fields.verify,
      early: !!fields.early,
      counted: fields.counted !== false,
      done: false,
      dueAt: fields.dueAt == null ? null : fields.dueAt,
      group: Number.isFinite(fields.group) ? fields.group : 0
    };
  }
  function activeDeckWords(state2) {
    const id = state2.settings.activeDeckId;
    if (!id) return [];
    return state2.words.filter((w) => w.deckId === id);
  }
  function limitOf(value, unlimited) {
    if (unlimited) return LIMIT_UNLIMITED;
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.floor(n));
  }
  function groupSizeOf(state2) {
    const n = Number(state2.settings.groupSize);
    return Number.isFinite(n) && n >= 1 ? Math.max(1, Math.floor(n)) : 10;
  }
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function() {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffleWithSeed(list, seedStr) {
    const rng = mulberry32(hashSeed(seedStr));
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function rebuildQueue(state2, now, earlyIds = null) {
    const today = ensureToday(state2, now);
    const deckWords = activeDeckWords(state2);
    const deckWordIds = new Set(deckWords.map((w) => w.id));
    const studied = new Set(today.studied);
    const limNew = limitOf(state2.settings.dailyNew, state2.settings.dailyNewUnlimited);
    const limReview = limitOf(state2.settings.dailyReview, state2.settings.dailyReviewUnlimited);
    const remainNew = Math.max(0, (limNew === LIMIT_UNLIMITED ? Infinity : limNew) - today.doneNew);
    const remainReview = Math.max(0, (limReview === LIMIT_UNLIMITED ? Infinity : limReview) - today.doneReview);
    undoLog.delete(today);
    const valid = new Set(state2.words.map((w) => w.id));
    const retries = [...today.parked || [], ...today.queue].filter(
      (it) => it && it.retry && !it.done && valid.has(it.wordId)
    );
    today.parked = retries.filter((it) => !deckWordIds.has(it.wordId));
    const pendingRetries = retries.filter((it) => deckWordIds.has(it.wordId));
    if (!deckWords.length) {
      today.queue = [];
      today.totalReview = today.doneReview;
      today.totalNew = today.doneNew;
      return today;
    }
    const retryWordIds = new Set(pendingRetries.map((it) => it.wordId));
    const reviewCandidates = deckWords.filter((w) => {
      if (studied.has(w.id) || retryWordIds.has(w.id)) return false;
      const p = state2.progress[w.id];
      if (!p || !p.answered || p.graduated) return false;
      return p.due != null && (p.due <= now || Boolean(earlyIds && earlyIds.has(w.id)));
    });
    const reviewLimit = remainReview === LIMIT_UNLIMITED ? reviewCandidates.length : Math.min(reviewCandidates.length, remainReview);
    let reviewSelected;
    if (reviewLimit <= 0) {
      reviewSelected = [];
    } else {
      const recentFirst = reviewCandidates.slice().sort((a, b) => {
        const pa = state2.progress[a.id] || {};
        const pb = state2.progress[b.id] || {};
        return (pb.lastReviewAt || 0) - (pa.lastReviewAt || 0) || (pa.due || 0) - (pb.due || 0);
      });
      if (reviewLimit >= reviewCandidates.length) {
        reviewSelected = recentFirst;
      } else {
        const earliestFirst = reviewCandidates.slice().sort((a, b) => {
          const pa = state2.progress[a.id] || {};
          const pb = state2.progress[b.id] || {};
          return (pa.lastReviewAt || 0) - (pb.lastReviewAt || 0) || (pa.due || 0) - (pb.due || 0);
        });
        const reserve = reviewLimit === 1 ? 1 : Math.min(Math.max(1, Math.floor(reviewLimit / 4)), reviewLimit - 1);
        const chosen = [];
        const chosenIds = /* @__PURE__ */ new Set();
        for (const w of recentFirst) {
          if (chosen.length >= reviewLimit - reserve) break;
          chosen.push(w);
          chosenIds.add(w.id);
        }
        for (const w of earliestFirst) {
          if (chosen.length >= reviewLimit) break;
          if (chosenIds.has(w.id)) continue;
          chosen.push(w);
          chosenIds.add(w.id);
        }
        for (const w of recentFirst) {
          if (chosen.length >= reviewLimit) break;
          if (chosenIds.has(w.id)) continue;
          chosen.push(w);
          chosenIds.add(w.id);
        }
        reviewSelected = chosen;
      }
    }
    const reviewItems = reviewSelected.map((w) => {
      const p = state2.progress[w.id];
      const early = Boolean(earlyIds && earlyIds.has(w.id) && p && p.due != null && p.due > now);
      return makeItem(today, {
        wordId: w.id,
        type: "review",
        counted: true,
        early,
        dueAt: !early && p && p.due != null && p.due > now ? p.due : null
      });
    });
    const newCandidates = deckWords.filter((w) => {
      if (studied.has(w.id) || retryWordIds.has(w.id)) return false;
      const p = state2.progress[w.id];
      return !p || !p.answered;
    });
    const newOrdered = shuffleWithSeed(
      newCandidates,
      `${today.date}|${state2.settings.activeDeckId || ""}|new`
    );
    const newItems = newOrdered.slice(0, remainNew === LIMIT_UNLIMITED ? newOrdered.length : remainNew).map((w) => makeItem(today, { wordId: w.id, type: "new", counted: true, dueAt: null }));
    const groupSize = groupSizeOf(state2);
    let groupIdx = 0;
    let inGroup = 0;
    const assignGroup = (it) => {
      if (inGroup >= groupSize) {
        groupIdx += 1;
        inGroup = 0;
      }
      it.group = groupIdx;
      inGroup += 1;
    };
    reviewItems.forEach(assignGroup);
    newItems.forEach(assignGroup);
    const lastGroup = Math.max(0, groupIdx);
    for (const it of pendingRetries) {
      if (it.verify) continue;
      it.dueAt = null;
      it.group = Number.isFinite(it.group) ? Math.min(Math.max(0, it.group), lastGroup) : lastGroup;
    }
    today.queue = [...reviewItems, ...newItems, ...pendingRetries];
    today.totalReview = today.doneReview + reviewItems.length;
    today.totalNew = today.doneNew + newItems.length;
    today.summaryGroup = null;
    return today;
  }
  function pickNextItem(today, now, currentQid = null) {
    if (!today) return null;
    let best = null;
    let bestGroup = Infinity;
    let bestIdx = Infinity;
    today.queue.forEach((it, idx) => {
      if (!it || it.done) return;
      if (it.dueAt != null && it.dueAt > now) return;
      const g = it.qid === currentQid ? -2 : it.verify ? -1 : Number.isFinite(it.group) ? it.group : 0;
      if (g < bestGroup || g === bestGroup && idx < bestIdx) {
        best = it;
        bestGroup = g;
        bestIdx = idx;
      }
    });
    return best;
  }
  function groupComplete(today, group) {
    if (!today) return true;
    return !today.queue.some((it) => it && !it.done && it.group === group);
  }
  function pendingItems(today) {
    if (!today) return [];
    return today.queue.filter((it) => it && !it.done);
  }
  function nextRetryAt(today) {
    let min = null;
    for (const it of pendingItems(today)) {
      if (it.dueAt != null && it.dueAt > 0) {
        if (min == null || it.dueAt < min) min = it.dueAt;
      }
    }
    return min;
  }
  function advanceStudyDay(state2, now) {
    const stats = state2.stats;
    const ds = dayStr(now);
    if (stats.lastStudyDate !== ds) {
      const yesterday = dayStr(startOfDay(now) - DAY_MS);
      stats.streakDays = stats.lastStudyDate === yesterday ? (stats.streakDays || 0) + 1 : 1;
      stats.lastStudyDate = ds;
    }
    if (!stats.streakDays) stats.streakDays = 1;
  }
  function markStudy(state2) {
    advanceStudyDay(state2, Date.now());
  }
  function snapshotToday(state2, today, wordId) {
    if (wordId) {
      if (!today.progressBefore || typeof today.progressBefore !== "object") today.progressBefore = {};
      if (!Object.prototype.hasOwnProperty.call(today.progressBefore, wordId)) {
        const prev = state2.progress[wordId];
        today.progressBefore[wordId] = prev && typeof prev === "object" ? JSON.parse(JSON.stringify(prev)) : null;
      }
    }
    if (!today.statsBefore) {
      today.statsBefore = {
        totalAnswered: state2.stats.totalAnswered || 0,
        streakDays: state2.stats.streakDays || 0,
        lastStudyDate: state2.stats.lastStudyDate || null
      };
    }
  }
  var undoLog = /* @__PURE__ */ new WeakMap();
  function canUndo(state2) {
    const t = state2.today;
    const log = undoLog.get(t);
    return !!log && log.queue === t.queue && log.deck === state2.settings.activeDeckId;
  }
  function undoAnswer(state2, now) {
    const t = state2.today;
    if (!canUndo(state2) || t.date !== dayStr(now)) return false;
    const log = undoLog.get(t);
    const id = log.item.wordId;
    t.queue.length = log.length;
    t.queue[log.index] = log.item;
    t.studied.length = log.studied;
    Object.assign(t, log.counters);
    if (!log.hadSnapshot) delete t.progressBefore[id];
    if (log.progress) state2.progress[id] = log.progress;
    else delete state2.progress[id];
    state2.stats = log.stats;
    undoLog.delete(t);
    return true;
  }
  function answerCard(state2, qid, action, now) {
    const today = ensureToday(state2, now);
    const item = today.queue.find((it) => it && it.qid === qid && !it.done);
    if (!item) return { ok: false, error: "卡片已处理或不存在" };
    if (!["know", "unknown", "easy"].includes(action)) return { ok: false, error: "未知操作" };
    const word = state2.words.find((w) => w.id === item.wordId);
    if (!word || item.dueAt != null && item.dueAt > now) return { ok: false, error: "暂不可作答" };
    const { seq, doneNew, doneReview, totalNew, totalReview, summaryGroup, statsBefore } = today;
    undoLog.set(today, {
      deck: state2.settings.activeDeckId,
      queue: today.queue,
      length: today.queue.length,
      index: today.queue.indexOf(item),
      item: { ...item },
      studied: today.studied.length,
      counters: { seq, doneNew, doneReview, totalNew, totalReview, summaryGroup, statsBefore },
      hadSnapshot: Object.prototype.hasOwnProperty.call(today.progressBefore, word.id),
      progress: state2.progress[word.id],
      stats: { ...state2.stats }
    });
    item.done = true;
    item.doneAt = now;
    if (item.counted && !item.retry) {
      if (item.type === "new") {
        today.doneNew += 1;
        today.totalNew = Math.max(today.totalNew, today.doneNew);
      } else {
        today.doneReview += 1;
        today.totalReview = Math.max(today.totalReview, today.doneReview);
      }
    }
    if (!today.studied.includes(item.wordId)) today.studied.push(item.wordId);
    if (!item.counted && !item.retry) {
      return { ok: true, item, word, progress: state2.progress[item.wordId] || null, retryAt: null };
    }
    if (item.early && action === "know") {
      snapshotToday(state2, today, null);
      state2.stats.totalAnswered = (state2.stats.totalAnswered || 0) + 1;
      markStudy(state2);
      return { ok: true, item, word, progress: state2.progress[item.wordId] || null, retryAt: null };
    }
    let progress = null;
    let retryAt = null;
    if (word) {
      snapshotToday(state2, today, item.wordId);
      const prev = state2.progress[item.wordId];
      if (item.verify && action !== "unknown") {
        progress = { ...prev, answered: prev.answered + 1, lastReviewAt: now };
      } else if (item.retry && !item.verify && action === "unknown" && prev) {
        progress = { ...prev, answered: prev.answered + 1, lastReviewAt: now, due: now + MIN_RETRY_MS };
      } else {
        progress = applyAnswer(prev, item.retry && action === "easy" ? "know" : action, now);
      }
      state2.progress[item.wordId] = progress;
      state2.stats.totalAnswered = (state2.stats.totalAnswered || 0) + 1;
      markStudy(state2);
      if (action === "unknown") {
        const retry = makeItem(today, {
          wordId: item.wordId,
          type: "review",
          retry: true,
          counted: false,
          dueAt: null,
          group: item.group
        });
        today.queue.push(retry);
      } else if (item.retry && !item.verify && dayStr(now + MIN_RETRY_MS) === today.date) {
        retryAt = now + MIN_RETRY_MS;
        today.queue.push(makeItem(today, {
          wordId: item.wordId,
          type: "review",
          retry: true,
          verify: true,
          counted: false,
          dueAt: retryAt,
          group: Number.MAX_SAFE_INTEGER
        }));
      }
    }
    return { ok: true, item, word, progress, retryAt };
  }
  function dropPendingRetries(state2, now) {
    const today = ensureToday(state2, now);
    undoLog.delete(today);
    for (const it of today.queue) {
      if (it && !it.done && it.retry) {
        it.done = true;
        it.doneAt = now;
        it.dropped = true;
      }
    }
  }
  function advanceReviews(state2, now) {
    const today = ensureToday(state2, now);
    const deckIds = new Set(activeDeckWords(state2).map((w) => w.id));
    const eligible = /* @__PURE__ */ new Set();
    const early = /* @__PURE__ */ new Set();
    for (const w of state2.words) {
      if (!deckIds.has(w.id)) continue;
      const p = state2.progress[w.id];
      if (!p || !p.answered || p.graduated) continue;
      eligible.add(w.id);
      if (p.due == null || p.due > now) early.add(w.id);
    }
    if (!eligible.size) return 0;
    today.studied = today.studied.filter((id) => !eligible.has(id));
    rebuildQueue(state2, now, early);
    return eligible.size;
  }
  function resetToday(state2, now) {
    state2.today = freshToday(dayStr(now));
    return rebuildQueue(state2, now);
  }
  function restartToday(state2, now) {
    const today = ensureToday(state2, now);
    const before = today.progressBefore && typeof today.progressBefore === "object" ? today.progressBefore : {};
    for (const [wordId, prev] of Object.entries(before)) {
      if (!state2.words.some((w) => w.id === wordId)) continue;
      if (prev && typeof prev === "object") state2.progress[wordId] = { ...prev };
      else delete state2.progress[wordId];
    }
    if (today.statsBefore && typeof today.statsBefore === "object") {
      const sb = today.statsBefore;
      state2.stats = {
        totalAnswered: Number.isFinite(sb.totalAnswered) ? Math.max(0, sb.totalAnswered) : 0,
        streakDays: Number.isFinite(sb.streakDays) ? Math.max(0, sb.streakDays) : 0,
        lastStudyDate: typeof sb.lastStudyDate === "string" ? sb.lastStudyDate : null
      };
    }
    state2.today = freshToday(dayStr(now));
    return rebuildQueue(state2, now);
  }
  function restartAllProgress(state2, now) {
    state2.progress = {};
    state2.stats = { totalAnswered: 0, streakDays: 0, lastStudyDate: null };
    state2.today = freshToday(dayStr(now));
    return rebuildQueue(state2, now);
  }
  function restartDeckProgress(state2, deckId, now) {
    const deck = state2.decks.find((d) => d.id === deckId);
    if (!deck) return { ok: false, error: "词库不存在" };
    const ids = new Set(state2.words.filter((w) => w.deckId === deckId).map((w) => w.id));
    let removedAnswered = 0;
    for (const id of ids) {
      const p = state2.progress[id];
      if (p && typeof p === "object") {
        removedAnswered += Number.isFinite(p.answered) ? Math.max(0, p.answered) : 0;
      }
      delete state2.progress[id];
    }
    state2.stats.totalAnswered = Math.max(0, (state2.stats.totalAnswered || 0) - removedAnswered);
    const today = ensureToday(state2, now);
    undoLog.delete(today);
    today.parked = today.parked.filter((it) => !ids.has(it.wordId));
    if (today.progressBefore && typeof today.progressBefore === "object") {
      for (const id of ids) delete today.progressBefore[id];
    }
    if (state2.settings.activeDeckId === deckId) {
      state2.today = freshToday(dayStr(now));
      state2.today.parked = today.parked;
      rebuildQueue(state2, now);
    } else {
      today.studied = today.studied.filter((id) => !ids.has(id));
      today.queue = today.queue.filter((it) => it && !ids.has(it.wordId));
      if (today.statsBefore && typeof today.statsBefore === "object") {
        const base = Number.isFinite(today.statsBefore.totalAnswered) ? today.statsBefore.totalAnswered : 0;
        today.statsBefore = { ...today.statsBefore, totalAnswered: Math.max(0, base - removedAnswered) };
      }
    }
    return { ok: true, deck, words: ids.size };
  }
  function addSeconds(state2, now, seconds) {
    const today = ensureToday(state2, now);
    today.seconds = Math.max(0, (today.seconds || 0) + seconds);
  }
  function deckStatusCounts(state2, deckId) {
    const words = state2.words.filter((w) => w.deckId === deckId);
    const res = { total: words.length, new: 0, learning: 0, mastered: 0, easy: 0 };
    for (const w of words) {
      res[wordStatus(state2.progress[w.id])] += 1;
      if (state2.progress[w.id] && state2.progress[w.id].easy) res.easy += 1;
    }
    return res;
  }
  function forecast7(state2, now) {
    const words = activeDeckWords(state2);
    const base = startOfDay(now);
    const result2 = [];
    for (let i = 0; i < 7; i++) {
      const dayStart = base + i * DAY_MS;
      const from = i === 0 ? -Infinity : dayStart;
      const to = i === 0 ? endOfDay(now) : dayStart + DAY_MS - 1;
      let count = 0;
      for (const w of words) {
        const p = state2.progress[w.id];
        if (!p || !p.answered || p.graduated || p.due == null) continue;
        if (p.due >= from && p.due <= to) count += 1;
      }
      result2.push({
        offset: i,
        start: dayStart,
        label: i === 0 ? "今天" : i === 1 ? "明天" : `${new Date(dayStart).getMonth() + 1}/${new Date(dayStart).getDate()}`,
        count
      });
    }
    return result2;
  }

  // src/store.js
  var STORAGE_KEY = "wordReciter.v1";
  var BACKUP_APP = "word-reciter";
  var BACKUP_VERSION = 1;
  var DECK_SHARE_FORMAT = "word-reciter-deck";
  var DECK_SHARE_VERSION = 1;
  var idCounter = 0;
  function uid(prefix = "id") {
    idCounter += 1;
    return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }
  function defaultSettings() {
    return {
      dailyNew: 20,
      dailyNewUnlimited: false,
      dailyReview: 80,
      dailyReviewUnlimited: false,
      groupSize: 10,
      activeDeckId: null,
      reminderTime: "20:00",
      reminderOn: true,
      shiftDays: 0,
      theme: "light",
      onboarded: false,
      synonymsVersion: 2
    };
  }
  function defaultStats() {
    return { totalAnswered: 0, streakDays: 0, lastStudyDate: null };
  }
  function createDefaultState() {
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      decks: [],
      words: [],
      progress: {},
      settings: defaultSettings(),
      stats: defaultStats(),
      today: null
    };
  }
  function activeDeck(state2) {
    return state2.decks.find((d) => d.id === state2.settings.activeDeckId) || null;
  }
  function seedSampleDeck(state2, sample) {
    if (state2.decks.length || !sample || !Array.isArray(sample.words)) return null;
    const now = Date.now();
    const deck = { id: "deck_sample", name: sample.name || "示例词库", createdAt: now };
    state2.decks.push(deck);
    for (const w of sample.words) {
      state2.words.push({
        id: uid("w"),
        deckId: deck.id,
        word: String(w.word || "").trim(),
        phonetic: String(w.phonetic || "").trim(),
        meaning: String(w.meaning || "").trim(),
        example: String(w.example || "").trim(),
        forms: String(w.forms || "").trim(),
        synonyms: String(w.synonyms || "").trim(),
        starred: false,
        createdAt: now
      });
    }
    state2.settings.activeDeckId = deck.id;
    return deck;
  }
  function syncSampleDeck(state2, sample) {
    if (!state2 || !sample || !Array.isArray(sample.words)) return 0;
    const deck = state2.decks.find((d) => d.id === "deck_sample");
    if (!deck) return 0;
    const existing = new Map(
      state2.words.filter((w) => w.deckId === deck.id).map((w) => [String(w.word || "").trim().toLowerCase(), w])
    );
    const now = Date.now();
    let added = 0;
    for (const w of sample.words) {
      const word = String(w.word || "").trim();
      if (!word) continue;
      const key = word.toLowerCase();
      const cur = existing.get(key);
      if (cur) {
        if (!cur.forms && w.forms) cur.forms = String(w.forms).trim();
        if (!cur.synonyms && w.synonyms) cur.synonyms = String(w.synonyms).trim();
        continue;
      }
      const entry = {
        id: uid("w"),
        deckId: deck.id,
        word,
        phonetic: String(w.phonetic || "").trim(),
        meaning: String(w.meaning || "").trim(),
        example: String(w.example || "").trim(),
        forms: String(w.forms || "").trim(),
        synonyms: String(w.synonyms || "").trim(),
        starred: false,
        createdAt: now
      };
      existing.set(key, entry);
      state2.words.push(entry);
      added += 1;
    }
    return added;
  }
  function createDeck(state2, name) {
    const clean = String(name || "").trim() || `新词库 ${state2.decks.length + 1}`;
    const deck = { id: uid("deck"), name: clean, createdAt: Date.now() };
    state2.decks.push(deck);
    if (!state2.settings.activeDeckId) state2.settings.activeDeckId = deck.id;
    return deck;
  }
  function findWordByText(state2, deckId, word) {
    const key = String(word || "").trim().toLowerCase();
    return state2.words.find((w) => w.deckId === deckId && w.word.trim().toLowerCase() === key) || null;
  }
  function addWord(state2, deckId, fields) {
    const word = {
      id: uid("w"),
      deckId,
      word: String(fields.word || "").trim(),
      phonetic: String(fields.phonetic || "").trim(),
      meaning: String(fields.meaning || "").trim(),
      example: String(fields.example || "").trim(),
      forms: String(fields.forms || "").trim(),
      synonyms: String(fields.synonyms || "").trim(),
      starred: !!fields.starred,
      createdAt: Date.now()
    };
    if (!word.word) return { ok: false, error: "单词不能为空" };
    state2.words.push(word);
    return { ok: true, word };
  }
  function updateWord(state2, wordId, patch) {
    const w = state2.words.find((x) => x.id === wordId);
    if (!w) return null;
    for (const k of ["word", "phonetic", "meaning", "example", "forms", "synonyms"]) {
      if (patch[k] != null) w[k] = String(patch[k]).trim();
    }
    if (patch.starred != null) w.starred = !!patch.starred;
    return w;
  }
  function deleteWord(state2, wordId) {
    state2.words = state2.words.filter((w) => w.id !== wordId);
    delete state2.progress[wordId];
    if (state2.today) {
      state2.today.parked = (state2.today.parked || []).filter((it) => it.wordId !== wordId);
      state2.today.queue = state2.today.queue.filter((it) => it.wordId !== wordId);
      state2.today.studied = state2.today.studied.filter((id) => id !== wordId);
    }
  }
  function deleteDeck(state2, deckId) {
    const removed = new Set(state2.words.filter((w) => w.deckId === deckId).map((w) => w.id));
    state2.decks = state2.decks.filter((d) => d.id !== deckId);
    state2.words = state2.words.filter((w) => w.deckId !== deckId);
    for (const id of removed) delete state2.progress[id];
    if (state2.today) {
      state2.today.parked = (state2.today.parked || []).filter((it) => !removed.has(it.wordId));
      state2.today.queue = state2.today.queue.filter((it) => !removed.has(it.wordId));
      state2.today.studied = state2.today.studied.filter((id) => !removed.has(id));
    }
    if (state2.settings.activeDeckId === deckId || !state2.decks.some((d) => d.id === state2.settings.activeDeckId)) {
      state2.settings.activeDeckId = state2.decks[0]?.id || null;
    }
  }
  function renameDeck(state2, deckId, name) {
    const d = state2.decks.find((x) => x.id === deckId);
    if (d) d.name = String(name || "").trim() || d.name;
    return d;
  }
  function importDeck(state2, name, words) {
    const deck = createDeck(state2, name);
    const seen = /* @__PURE__ */ new Set();
    let added = 0;
    let skipped = 0;
    for (const w of words) {
      const key = String(w.word || "").trim().toLowerCase();
      if (!key) continue;
      if (seen.has(key)) {
        skipped += 1;
        continue;
      }
      seen.add(key);
      state2.words.push({
        id: uid("w"),
        deckId: deck.id,
        word: String(w.word || "").trim(),
        phonetic: String(w.phonetic || "").trim(),
        meaning: String(w.meaning || "").trim(),
        example: String(w.example || "").trim(),
        forms: String(w.forms || "").trim(),
        synonyms: String(w.synonyms || "").trim(),
        starred: !!w.starred,
        createdAt: Date.now()
      });
      added += 1;
    }
    state2.settings.activeDeckId = deck.id;
    return { deck, added, skipped };
  }
  function buildDeckExport(state2, deckId, now = Date.now()) {
    const deck = state2.decks.find((d) => d.id === deckId);
    if (!deck) throw new Error("词库不存在");
    const words = state2.words.filter((w) => w.deckId === deckId).map((w) => ({
      word: String(w.word || "").trim(),
      phonetic: String(w.phonetic || "").trim(),
      meaning: String(w.meaning || "").trim(),
      example: String(w.example || "").trim(),
      forms: String(w.forms || "").trim(),
      synonyms: String(w.synonyms || "").trim()
    })).filter((w) => w.word);
    return {
      format: DECK_SHARE_FORMAT,
      version: DECK_SHARE_VERSION,
      name: deck.name,
      exportedAt: new Date(now).toISOString(),
      wordCount: words.length,
      words
    };
  }
  function exportDeckText(state2, deckId, now = Date.now()) {
    return JSON.stringify(buildDeckExport(state2, deckId, now), null, 2);
  }
  function isDeckShareObject(obj) {
    return !!(obj && typeof obj === "object" && obj.format === DECK_SHARE_FORMAT && Array.isArray(obj.words));
  }
  function normalizeProgress(p) {
    const base = newProgress();
    if (!p || typeof p !== "object") return base;
    const ease = Number.isFinite(p.ease) ? Math.min(2.9, Math.max(1.3, p.ease)) : EASE_DEFAULT;
    return {
      due: typeof p.due === "number" ? p.due : null,
      interval: Number.isFinite(p.interval) ? Math.max(0, p.interval) : 0,
      ease,
      reps: Number.isFinite(p.reps) ? p.reps : 0,
      lapses: Number.isFinite(p.lapses) ? p.lapses : 0,
      lastReviewAt: typeof p.lastReviewAt === "number" ? p.lastReviewAt : null,
      graduated: !!p.graduated,
      answered: Number.isFinite(p.answered) ? p.answered : 0,
      // 旧存档没有 easy 字段：只有“太简单”会提高 ease，因此用 ease > 默认值 回填标记
      easy: typeof p.easy === "boolean" ? p.easy : ease > EASE_DEFAULT + 1e-4
    };
  }
  function normalizeState(raw) {
    const state2 = createDefaultState();
    if (!raw || typeof raw !== "object") return state2;
    const decks = Array.isArray(raw.decks) ? raw.decks : [];
    const words = Array.isArray(raw.words) ? raw.words : [];
    state2.decks = decks.filter((d) => d && typeof d === "object").map((d, i) => ({
      id: String(d.id || `deck_${i}`),
      name: String(d.name || `词库 ${i + 1}`).trim() || `词库 ${i + 1}`,
      createdAt: Number.isFinite(d.createdAt) ? d.createdAt : Date.now()
    }));
    const deckIds = new Set(state2.decks.map((d) => d.id));
    state2.words = words.filter((w) => w && typeof w === "object" && w.word && deckIds.has(String(w.deckId))).map((w, i) => ({
      id: String(w.id || `w_${i}`),
      deckId: String(w.deckId),
      word: String(w.word).trim(),
      phonetic: String(w.phonetic || "").trim(),
      meaning: String(w.meaning || "").trim(),
      example: String(w.example || "").trim(),
      forms: String(w.forms || "").trim(),
      synonyms: String(w.synonyms || "").trim(),
      starred: !!w.starred,
      createdAt: Number.isFinite(w.createdAt) ? w.createdAt : Date.now()
    }));
    const wordIds = new Set(state2.words.map((w) => w.id));
    const progress = {};
    if (raw.progress && typeof raw.progress === "object") {
      for (const [id, p] of Object.entries(raw.progress)) {
        if (wordIds.has(id)) progress[id] = normalizeProgress(p);
      }
    }
    state2.progress = progress;
    const now = Date.now();
    for (const p of Object.values(progress)) {
      if (!p.graduated) continue;
      p.graduated = false;
      if (p.due == null) {
        p.due = startOfDay(now);
      }
    }
    const s2 = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
    const synVer = Number.isFinite(Number(s2.synonymsVersion)) ? Number(s2.synonymsVersion) : 0;
    if (synVer < 2) {
      for (const w of state2.words) {
        if (w.deckId !== "deck_sample") w.synonyms = "";
      }
    }
    const normLimit = (v, def) => {
      if (v == null || String(v).trim() === "") return def;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : def;
    };
    const validTime = (v) => {
      const m = /^(\d{2}):(\d{2})$/.exec(String(v || ""));
      return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
    };
    state2.settings = {
      ...defaultSettings(),
      dailyNew: normLimit(s2.dailyNew, 20),
      dailyNewUnlimited: !!s2.dailyNewUnlimited,
      dailyReview: normLimit(s2.dailyReview, 80),
      dailyReviewUnlimited: !!s2.dailyReviewUnlimited,
      groupSize: Math.min(100, Math.max(1, normLimit(s2.groupSize, 10) || 10)),
      activeDeckId: deckIds.has(s2.activeDeckId) ? s2.activeDeckId : state2.decks[0]?.id || null,
      reminderTime: validTime(s2.reminderTime) ? s2.reminderTime : "20:00",
      reminderOn: s2.reminderOn !== false,
      shiftDays: Number.isFinite(s2.shiftDays) && s2.shiftDays > 0 ? Math.min(3650, Math.floor(s2.shiftDays)) : 0,
      theme: s2.theme === "dark" || s2.theme === "system" || s2.theme === "light" ? s2.theme : "light",
      onboarded: !!s2.onboarded,
      synonymsVersion: 2
    };
    const st = raw.stats && typeof raw.stats === "object" ? raw.stats : {};
    state2.stats = {
      totalAnswered: Number.isFinite(st.totalAnswered) ? Math.max(0, st.totalAnswered) : 0,
      streakDays: Number.isFinite(st.streakDays) ? Math.max(0, st.streakDays) : 0,
      lastStudyDate: typeof st.lastStudyDate === "string" ? st.lastStudyDate : null
    };
    if (raw.today && typeof raw.today === "object") {
      const t = freshToday(String(raw.today.date || dayStr(Date.now())));
      t.totalReview = Number(raw.today.totalReview) || 0;
      t.totalNew = Number(raw.today.totalNew) || 0;
      t.doneReview = Number(raw.today.doneReview) || 0;
      t.doneNew = Number(raw.today.doneNew) || 0;
      t.seconds = Number(raw.today.seconds) || 0;
      t.studied = Array.isArray(raw.today.studied) ? raw.today.studied.filter((id) => wordIds.has(id)) : [];
      t.seq = Number(raw.today.seq) || 1;
      t.extraRound = !!raw.today.extraRound;
      t.progressBefore = {};
      const rawBefore = raw.today.progressBefore;
      if (rawBefore && typeof rawBefore === "object" && !Array.isArray(rawBefore)) {
        for (const [wid, prev] of Object.entries(rawBefore)) {
          if (!wordIds.has(wid)) continue;
          t.progressBefore[wid] = prev && typeof prev === "object" ? { ...prev } : null;
        }
      }
      const rawStatsBefore = raw.today.statsBefore;
      t.statsBefore = rawStatsBefore && typeof rawStatsBefore === "object" ? {
        totalAnswered: Number.isFinite(rawStatsBefore.totalAnswered) ? Math.max(0, rawStatsBefore.totalAnswered) : 0,
        streakDays: Number.isFinite(rawStatsBefore.streakDays) ? Math.max(0, rawStatsBefore.streakDays) : 0,
        lastStudyDate: typeof rawStatsBefore.lastStudyDate === "string" ? rawStatsBefore.lastStudyDate : null
      } : null;
      const readItems = (items) => (Array.isArray(items) ? items : []).filter((it) => it && wordIds.has(it.wordId)).map((it) => ({
        qid: Number.isFinite(it.qid) ? it.qid : t.seq++,
        wordId: it.wordId,
        type: it.type === "new" ? "new" : "review",
        retry: !!it.retry,
        counted: it.counted !== false,
        done: !!it.done,
        early: !!it.early,
        verify: !!it.verify,
        dueAt: it.retry && !it.verify ? null : Number.isFinite(it.dueAt) ? it.dueAt : null,
        doneAt: typeof it.doneAt === "number" ? it.doneAt : null,
        dropped: !!it.dropped,
        group: Number.isFinite(it.group) ? it.group : 0
      }));
      t.queue = readItems(raw.today.queue);
      t.parked = readItems(raw.today.parked).filter((it) => it.retry && !it.done);
      for (const item of [...t.queue, ...t.parked]) t.seq = Math.max(t.seq, item.qid + 1);
      const hasSnapshot = Object.prototype.hasOwnProperty.call(raw.today, "progressBefore");
      if (!hasSnapshot && t.studied.length) {
        const todayStart = (/* @__PURE__ */ new Date(`${t.date}T00:00:00`)).getTime();
        const dueToday = Number.isFinite(todayStart) ? todayStart - 1e3 : 0;
        for (const wid of t.studied) {
          const p = state2.progress[wid];
          const item = t.queue.find((it) => it.wordId === wid && !it.retry) || null;
          if (item && item.early) {
            t.progressBefore[wid] = p && typeof p === "object" ? { ...p } : null;
          } else if (item && item.type === "new") {
            t.progressBefore[wid] = null;
          } else if (item && item.type === "review") {
            t.progressBefore[wid] = p && typeof p === "object" ? { ...p, due: dueToday, graduated: false } : null;
          } else {
            const isReview = p && typeof p === "object" && (p.answered || 0) >= 2;
            t.progressBefore[wid] = isReview ? { ...p, due: dueToday, graduated: false } : null;
          }
        }
        const answeredToday = t.queue.filter((it) => it.done && (it.counted || it.retry)).length;
        t.statsBefore = {
          totalAnswered: Math.max(0, (state2.stats.totalAnswered || 0) - answeredToday),
          streakDays: state2.stats.streakDays || 0,
          lastStudyDate: state2.stats.lastStudyDate || null
        };
      }
      state2.today = t;
    }
    return state2;
  }
  function readSnapshot(raw) {
    if (typeof raw === "string") raw = JSON.parse(raw);
    if (!raw || !Array.isArray(raw.words) || !Array.isArray(raw.decks) || !raw.progress || typeof raw.progress !== "object" || Array.isArray(raw.progress) || Object.values(raw.progress).some((p) => !p || typeof p !== "object" || Array.isArray(p)) || raw.app && raw.app !== BACKUP_APP || raw.version > BACKUP_VERSION) {
      throw new Error("无法识别存档格式");
    }
    const state2 = normalizeState(raw);
    if (state2.words.length !== raw.words.length || state2.decks.length !== raw.decks.length || new Set(state2.words.map((w) => w.id)).size !== state2.words.length || new Set(state2.decks.map((d) => d.id)).size !== state2.decks.length || Object.keys(state2.progress).length !== Object.keys(raw.progress).length) {
      throw new Error("存档中的词库或进度不完整");
    }
    return state2;
  }
  function buildBackup(state2, now = Date.now()) {
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: new Date(now).toISOString(),
      decks: state2.decks,
      words: state2.words,
      progress: state2.progress,
      settings: state2.settings,
      stats: state2.stats
    };
  }
  function exportBackupText(state2, now = Date.now()) {
    return JSON.stringify(buildBackup(state2, now), null, 2);
  }
  function isBackupObject(obj) {
    return !!(obj && typeof obj === "object" && (obj.app === BACKUP_APP || Array.isArray(obj.decks) && Array.isArray(obj.words) && obj.progress && typeof obj.progress === "object"));
  }
  function restoreFromBackup(obj) {
    if (!isBackupObject(obj)) throw new Error("不是有效的备份文件");
    if (!Array.isArray(obj.decks) || !Array.isArray(obj.words)) throw new Error("备份缺少词库数据");
    const state2 = readSnapshot(obj);
    state2.today = null;
    state2.settings.onboarded = true;
    return state2;
  }
  function stripBom(text) {
    return String(text || "").replace(/^\uFEFF/, "");
  }

  // src/importer.js
  var FIELDS = ["word", "phonetic", "meaning", "example"];
  var FIELD_LABELS = { word: "单词", phonetic: "音标", meaning: "释义", example: "例句" };
  var ALIASES = {
    word: ["word", "words", "term", "headword", "spelling", "english", "vocab", "vocabulary", "单词", "英文", "英文单词", "词汇", "单词拼写"],
    phonetic: ["phonetic", "phonetics", "ipa", "pronunciation", "音标", "读音", "发音"],
    meaning: ["meaning", "definition", "translation", "sense", "explain", "释义", "中文", "中文释义", "意思", "词义", "解释", "翻译"],
    example: ["example", "examples", "sentence", "sample", "例句", "例子", "示例"]
  };
  function normalizeHeader(s2) {
    return String(s2 || "").trim().toLowerCase().replace(/[\s_\-:：/\\()（）[\]【】.。]+/g, "");
  }
  var CJK_RE = /[\u4e00-\u9fff]/;
  function aliasMatch(text, field) {
    const n = normalizeHeader(text);
    if (!n) return false;
    for (const alias of ALIASES[field]) {
      const a = normalizeHeader(alias);
      if (n === a) return true;
      if (CJK_RE.test(a) && n.includes(a)) return true;
    }
    return false;
  }
  function guessHeaderMapping(firstRow) {
    if (!firstRow || !firstRow.length) return null;
    const mapping = { word: -1, phonetic: -1, meaning: -1, example: -1 };
    let matched = 0;
    firstRow.forEach((cell, i) => {
      for (const f2 of FIELDS) {
        if (mapping[f2] === -1 && aliasMatch(cell, f2)) {
          mapping[f2] = i;
          matched += 1;
          break;
        }
      }
    });
    if (mapping.word === -1) return null;
    return matched >= 1 ? mapping : null;
  }
  function detectDelimiter(text) {
    const lines = stripBom(text).split(/\r?\n/).filter((l) => l.trim()).slice(0, 30);
    if (!lines.length) return null;
    const candidates = ["	", "|", ",", ";"];
    let best = null;
    let bestScore = 0;
    for (const d of candidates) {
      let lineHits = 0;
      let count = 0;
      for (const line of lines) {
        const c = line.split(d).length - 1;
        if (c > 0) lineHits += 1;
        count += c;
      }
      const score = lineHits * 100 + count;
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    }
    return bestScore > 0 ? best : null;
  }
  function splitDelimitedLine(line, delim) {
    let s2 = line.trim();
    if (delim === "|") {
      if (s2.startsWith("|")) s2 = s2.slice(1);
      if (s2.endsWith("|")) s2 = s2.slice(0, -1);
    }
    const cells = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < s2.length; i++) {
      const c = s2[i];
      if (inQ) {
        if (c === '"') {
          if (s2[i + 1] === '"') {
            cur += '"';
            i++;
          } else inQ = false;
        } else cur += c;
      } else if (c === '"' && cur.trim() === "") {
        inQ = true;
      } else if (c === delim) {
        cells.push(cur.trim());
        cur = "";
      } else cur += c;
    }
    cells.push(cur.trim());
    return cells;
  }
  function isMarkdownSeparator(line) {
    const t = line.trim();
    if (!t.includes("-")) return false;
    return /^[\s|:\-]+$/.test(t);
  }
  function defaultMapping(columnCount) {
    if (columnCount <= 1) return { word: 0, phonetic: -1, meaning: -1, example: -1 };
    if (columnCount === 2) return { word: 0, phonetic: -1, meaning: 1, example: -1 };
    if (columnCount === 3) return { word: 0, phonetic: 1, meaning: 2, example: -1 };
    return { word: 0, phonetic: 1, meaning: 2, example: 3 };
  }
  function parseTextTable(text, opts = {}) {
    const clean = stripBom(text).replace(/\r\n?/g, "\n");
    const delimiter = opts.delimiter !== void 0 ? opts.delimiter : detectDelimiter(clean);
    const lines = clean.split("\n").map((l) => l.trim()).filter((l) => l && !isMarkdownSeparator(l));
    let rows = lines.map((l) => delimiter ? splitDelimitedLine(l, delimiter) : [l]);
    rows = rows.filter((r) => r.some((c) => c !== ""));
    if (!rows.length) {
      return { delimiter, headerSkipped: false, headers: null, mapping: defaultMapping(1), rows: [], columns: 1 };
    }
    let headers = null;
    let headerSkipped = false;
    let mapping = guessHeaderMapping(rows[0]);
    if (mapping) {
      headerSkipped = true;
      headers = rows[0];
      rows = rows.slice(1);
    } else {
      mapping = defaultMapping(Math.max(...rows.map((r) => r.length)));
    }
    const columns = Math.max(
      headers ? headers.length : 0,
      1,
      ...rows.map((r) => r.length)
    );
    rows = rows.map((r) => {
      const copy = r.slice();
      while (copy.length < columns) copy.push("");
      return copy;
    });
    return { delimiter, headerSkipped, headers, mapping, rows, columns };
  }
  function mapRowToWord(row, mapping) {
    const get = (idx) => idx != null && idx >= 0 ? String(row[idx] ?? "").trim() : "";
    return {
      word: get(mapping.word),
      phonetic: get(mapping.phonetic),
      meaning: get(mapping.meaning),
      example: get(mapping.example)
    };
  }
  function dedupeWords(records) {
    const map = /* @__PURE__ */ new Map();
    let duplicates = 0;
    let emptySkipped = 0;
    for (const r of records) {
      const word = String(r && r.word ? r.word : "").trim();
      if (!word) {
        emptySkipped += 1;
        continue;
      }
      const key = word.toLowerCase().replace(/\s+/g, " ");
      if (map.has(key)) {
        duplicates += 1;
        const prev = map.get(key);
        for (const f2 of ["phonetic", "meaning", "example", "forms", "synonyms"]) {
          if (!prev[f2] && r[f2]) prev[f2] = String(r[f2]).trim();
        }
        continue;
      }
      map.set(key, {
        word,
        phonetic: String(r.phonetic || "").trim(),
        meaning: String(r.meaning || "").trim(),
        example: String(r.example || "").trim(),
        forms: String(r.forms || "").trim(),
        synonyms: String(r.synonyms || "").trim()
      });
    }
    return { words: [...map.values()], duplicates, emptySkipped };
  }
  function buildWordsFromTable(parsed) {
    const records = parsed.rows.map((row) => mapRowToWord(row, parsed.mapping));
    return dedupeWords(records);
  }
  function pickField(obj, field) {
    if (!obj || typeof obj !== "object") return "";
    for (const [k, v] of Object.entries(obj)) {
      if (v == null) continue;
      if (normalizeHeader(k) === normalizeHeader(field)) return v;
      if (ALIASES[field] && aliasMatch(k, field)) return v;
    }
    return "";
  }
  function toText(v) {
    if (v == null) return "";
    if (Array.isArray(v)) return v.map(toText).filter(Boolean).join("\n");
    if (typeof v === "object") return JSON.stringify(v);
    return String(v).trim();
  }
  function mapJSONWordItem(item) {
    if (typeof item === "string") return { word: item.trim(), phonetic: "", meaning: "", example: "" };
    if (!item || typeof item !== "object") return null;
    return {
      word: toText(pickField(item, "word")),
      phonetic: toText(pickField(item, "phonetic")),
      meaning: toText(pickField(item, "meaning")),
      example: toText(pickField(item, "example")),
      forms: toText(pickField(item, "forms")),
      synonyms: toText(pickField(item, "synonyms"))
    };
  }
  function parseJSONImport(text) {
    let data;
    try {
      data = JSON.parse(stripBom(text));
    } catch (e) {
      throw new Error("JSON 格式错误：" + e.message);
    }
    if (isDeckShareObject(data)) {
      const records2 = [];
      for (const item of data.words) {
        const rec = mapJSONWordItem(item);
        if (rec) records2.push(rec);
      }
      const { words: words2, duplicates: duplicates2, emptySkipped: emptySkipped2 } = dedupeWords(records2);
      return {
        type: "words",
        format: "deck",
        sharedDeck: true,
        name: toText(data.name || data.deckName || data.title || ""),
        words: words2,
        duplicates: duplicates2,
        emptySkipped: emptySkipped2
      };
    }
    if (isBackupObject(data)) return { type: "backup", data };
    let name = "";
    let list = null;
    if (Array.isArray(data)) list = data;
    else if (data && typeof data === "object" && Array.isArray(data.words)) {
      list = data.words;
      name = toText(data.name || data.deckName || data.title || "");
    } else if (data && typeof data === "object" && pickField(data, "word")) {
      list = [data];
    }
    if (!list) throw new Error("无法识别的 JSON 格式：需要单词数组、{ name, words } 对象或完整备份");
    const records = [];
    for (const item of list) {
      const rec = mapJSONWordItem(item);
      if (rec) records.push(rec);
    }
    const { words, duplicates, emptySkipped } = dedupeWords(records);
    return { type: "words", name, words, duplicates, emptySkipped };
  }
  function looksLikeJSON(text) {
    const t = stripBom(text).trim();
    return t.startsWith("{") || t.startsWith("[");
  }
  function parseImportText(text, opts = {}) {
    const clean = stripBom(text);
    if (!clean.trim()) throw new Error("内容为空");
    if (opts.forceJSON || looksLikeJSON(clean) && tryJSON(clean)) {
      const r = parseJSONImport(clean);
      if (r.type === "backup") return { type: "backup", data: r.data };
      return {
        type: "words",
        format: r.format || "json",
        sharedDeck: !!r.sharedDeck,
        deckName: r.name,
        words: r.words,
        duplicates: r.duplicates,
        emptySkipped: r.emptySkipped
      };
    }
    const parsed = parseTextTable(clean, opts);
    const built = buildWordsFromTable(parsed);
    return {
      type: "words",
      format: "table",
      parsed,
      deckName: "",
      words: built.words,
      duplicates: built.duplicates,
      emptySkipped: built.emptySkipped,
      totalRows: parsed.rows.length
    };
  }
  function tryJSON(text) {
    try {
      JSON.parse(text);
      return true;
    } catch {
      return false;
    }
  }

  // src/lookup.js
  var chunkCache = /* @__PURE__ */ new Map();
  function chunkName(word) {
    const ch = word[0].toLowerCase();
    return /^[a-z]$/.test(ch) ? ch : "other";
  }
  async function loadChunk(ch) {
    if (chunkCache.has(ch)) return chunkCache.get(ch);
    const res = await fetch(`data/dict/${ch}.json`, { cache: "force-cache" });
    if (!res.ok) throw new Error("离线词表分片不存在: " + ch);
    const buf = await res.arrayBuffer();
    const text = new TextDecoder("utf-8").decode(buf);
    const arr = JSON.parse(text);
    const map = /* @__PURE__ */ new Map();
    for (const row of arr) {
      if (!Array.isArray(row) || !row[0]) continue;
      map.set(String(row[0]).toLowerCase(), {
        w: row[0],
        p: row[1] || "",
        m: row[2] || "",
        f: row[3] || ""
      });
    }
    chunkCache.set(ch, map);
    return map;
  }
  function validWord(word) {
    return /^[A-Za-z][A-Za-z'\- ]*$/.test(String(word || "").trim());
  }
  async function lookupOffline(word) {
    const w = String(word || "").trim();
    if (!validWord(w)) return null;
    try {
      const map = await loadChunk(chunkName(w));
      const hit = map.get(w.toLowerCase());
      if (!hit) return null;
      return { phonetic: hit.p || "", meaning: hit.m || "", forms: hit.f || "", source: "offline" };
    } catch (e) {
      console.warn("离线查词失败", e);
      return null;
    }
  }
  async function lookupOnline(word) {
    const w = String(word || "").trim();
    if (!validWord(w)) return null;
    try {
      const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8e3) });
      if (!res.ok) return null;
      const data = await res.json();
      const entry = Array.isArray(data) ? data[0] : null;
      if (!entry) return null;
      let phonetic = entry.phonetic || "";
      for (const ph of entry.phonetics || []) {
        if (ph && ph.text) {
          phonetic = ph.text;
          break;
        }
      }
      const lines = [];
      for (const m of entry.meanings || []) {
        const defs = (m.definitions || []).map((d) => d && d.definition).filter(Boolean).slice(0, 2);
        if (defs.length) lines.push(`[${m.partOfSpeech || ""}] ${defs.join("; ")}`);
        if (lines.length >= 3) break;
      }
      if (!lines.length) return null;
      return { phonetic, meaning: lines.join("\n"), source: "online" };
    } catch (e) {
      console.warn("在线查词失败", e);
      return null;
    }
  }
  async function lookupWord(word) {
    const offline = await lookupOffline(word);
    if (offline) return offline;
    const online = await lookupOnline(word);
    if (online) return online;
    return null;
  }
  var POS_TAGS = { n: "n", v: "v", adj: "adj", adv: "adv" };
  var POS_MARKERS = {
    n: "n",
    v: "v",
    vt: "v",
    vi: "v",
    vlink: "v",
    a: "adj",
    adj: "adj",
    ad: "adv",
    adv: "adv",
    prep: "prep",
    conj: "conj",
    pron: "pron",
    num: "num",
    int: "int",
    interj: "int",
    art: "art",
    aux: "aux",
    modal: "v",
    usage: "other"
  };
  var GENERIC_ONE = new Set("使做说干弄搞为成让叫来去到在有是能会要把被给".split(""));
  function parsePosBlocks(text) {
    const blocks = {};
    let cur = null;
    const re = /^((?:(?:n|vt|vi|v|vlink|a|adj|ad|adv|prep|conj|pron|num|int|interj|art|aux|modal|usage)\.\s*)+)/i;
    for (const line of String(text || "").split(/\n/)) {
      let rest = line.trim();
      let pos = [];
      const m = re.exec(rest);
      if (m) {
        const toks = m[1].match(/[a-z]+\./gi) || [];
        pos = [...new Set(toks.map((t) => POS_MARKERS[t.replace(".", "").toLowerCase()]).filter(Boolean))];
        rest = rest.slice(m[0].length);
        cur = pos[0] || cur;
      }
      if (!rest) continue;
      for (const p of pos.length ? pos : cur ? [cur] : ["other"]) (blocks[p] || (blocks[p] = [])).push(rest);
    }
    return blocks;
  }
  function cjkChunks(text) {
    return String(text || "").split(/[^\u4e00-\u9fff]+/).map((s2) => s2.trim()).filter(Boolean);
  }
  function headSense(meaning, offlineMeaning) {
    const blocks = parsePosBlocks(meaning || offlineMeaning || "");
    let pos = Object.keys(blocks)[0] || null;
    let text = pos ? blocks[pos].join(" ") : String(meaning || offlineMeaning || "");
    if (!text && offlineMeaning) {
      const b2 = parsePosBlocks(offlineMeaning);
      pos = Object.keys(b2)[0] || null;
      text = pos ? b2[pos].join(" ") : "";
    }
    let chunks = cjkChunks(text);
    const meaningful = chunks.filter((c) => c.length > 1 || !GENERIC_ONE.has(c));
    if (meaningful.length) chunks = meaningful;
    return { pos, chunks };
  }
  async function lookupEntry(word) {
    try {
      const map = await loadChunk(chunkName(word));
      return map.get(String(word || "").trim().toLowerCase()) || null;
    } catch {
      return null;
    }
  }
  async function lookupSynonyms(word, meaning = "") {
    const w = String(word || "").trim();
    if (!validWord(w)) return "";
    const headEntry = await lookupEntry(w);
    const head = headSense(meaning, headEntry ? headEntry.m : "");
    if (!head.chunks.length) return "";
    const headForms = headEntry ? String(headEntry.f || "") : "";
    let data = [];
    try {
      const res = await fetch(
        `https://api.datamuse.com/words?rel_syn=${encodeURIComponent(w)}&max=100&md=fp`,
        { signal: AbortSignal.timeout(6e3) }
      );
      if (!res.ok) return "";
      data = await res.json();
    } catch (e) {
      console.warn("Datamuse 近义词查询失败", e);
      return "";
    }
    const cands = [];
    for (const item of Array.isArray(data) ? data : []) {
      const cw = String(item && item.word || "").trim();
      if (!cw || cw.toLowerCase() === w.toLowerCase()) continue;
      let f2 = 0;
      const tags = [];
      for (const t of item && item.tags || []) {
        if (String(t).startsWith("f:")) f2 = parseFloat(String(t).slice(2)) || 0;
        else if (POS_TAGS[t]) tags.push(POS_TAGS[t]);
      }
      if (f2 < 1.5) continue;
      if (head.pos && head.pos !== "other" && !tags.includes(head.pos)) continue;
      if (headForms && new RegExp(`\\b${cw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(headForms)) continue;
      cands.push({ word: cw, f: f2 });
    }
    cands.sort((a, b) => b.f - a.f);
    const out = [];
    for (const c of cands) {
      if (out.length >= 3) break;
      const entry = await lookupEntry(c.word);
      if (!entry) continue;
      const blocks = parsePosBlocks(entry.m);
      let text;
      if (head.pos && head.pos !== "other") text = (blocks[head.pos] || []).join(" ");
      else text = entry.m;
      if (!text.trim()) continue;
      const cchunks = cjkChunks(text);
      const fit = head.chunks.some(
        (hc) => hc.length === 1 ? cchunks.some((cc) => cc.includes(hc)) : cchunks.some((cc) => cc === hc)
      );
      if (fit) out.push(c.word);
    }
    return out.join(", ");
  }
  var examplesPromise = null;
  async function loadBundledExamples() {
    if (!examplesPromise) {
      examplesPromise = fetch("data/examples.json", { cache: "force-cache" }).then((res) => res.ok ? res.json() : {}).catch(() => ({}));
    }
    return examplesPromise;
  }
  async function lookupBundledExample(word) {
    const key = String(word || "").trim().toLowerCase();
    if (!key) return "";
    try {
      const map = await loadBundledExamples();
      return String(map && map[key] || "").trim();
    } catch {
      return "";
    }
  }
  var POS_FULL = { n: "noun", v: "verb", adj: "adjective", adv: "adverb" };
  async function lookupExampleOnline(word, meaning = "") {
    const w = String(word || "").trim();
    if (!validWord(w)) return "";
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`,
        { signal: AbortSignal.timeout(8e3) }
      );
      if (!res.ok) return "";
      const data = await res.json();
      const head = headSense(meaning, "");
      const want = head.pos && POS_FULL[head.pos] ? POS_FULL[head.pos] : "";
      let fallback = "";
      for (const entry of Array.isArray(data) ? data : []) {
        for (const m of entry.meanings || []) {
          for (const d of m.definitions || []) {
            const ex = String(d && d.example || "").trim();
            if (!ex) continue;
            if (want && m.partOfSpeech === want) return ex;
            if (!fallback) fallback = ex;
          }
        }
      }
      return fallback;
    } catch (e) {
      console.warn("在线例句查询失败", e);
      return "";
    }
  }
  async function lookupExample(word, meaning = "") {
    const bundled = await lookupBundledExample(word);
    if (bundled) return bundled;
    return lookupExampleOnline(word, meaning);
  }

  // src/native.js
  init_dist();
  var NOTIFICATION_ID = 9001;
  var REMINDER_CHANNEL_ID = "study-reminder";
  var REMINDER_BASE_ID = 9100;
  var REMINDER_WINDOW_DAYS = 60;
  function parseReminderTime(value) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(value || "20:00");
    return {
      hour: m ? Math.min(23, Math.max(0, parseInt(m[1], 10))) : 20,
      minute: m ? Math.min(59, Math.max(0, parseInt(m[2], 10))) : 0
    };
  }
  function buildReminderTimes(hour, minute, days = REMINDER_WINDOW_DAYS, now = Date.now()) {
    const first = new Date(now);
    first.setHours(hour, minute, 0, 0);
    if (first.getTime() <= now + 1e3) first.setDate(first.getDate() + 1);
    const out = [];
    for (let i = 0; i < days; i++) {
      out.push(new Date(first.getTime()));
      first.setDate(first.getDate() + 1);
    }
    return out;
  }
  function reminderCancelList() {
    const list = [{ id: NOTIFICATION_ID }];
    for (let i = 0; i < REMINDER_WINDOW_DAYS; i++) list.push({ id: REMINDER_BASE_ID + i });
    return list;
  }
  function isNative() {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  }
  async function syncStatusBar(dark) {
    if (!isNative()) return;
    try {
      const { StatusBar: StatusBar2, Style: Style2 } = await Promise.resolve().then(() => (init_esm(), esm_exports));
      await StatusBar2.setStyle({ style: dark ? Style2.Dark : Style2.Light });
    } catch (e) {
      console.warn("设置状态栏样式失败", e);
    }
  }
  async function speak(text, lang = "en-US") {
    const t = String(text || "").trim();
    if (!t) return false;
    if (isNative()) {
      try {
        const { TextToSpeech: TextToSpeech2 } = await Promise.resolve().then(() => (init_esm2(), esm_exports2));
        await TextToSpeech2.stop();
        await TextToSpeech2.speak({ text: t, lang, rate: 0.95, pitch: 1, volume: 1 });
        return true;
      } catch (e) {
        console.warn("原生 TTS 失败，尝试 web speechSynthesis", e);
      }
    }
    try {
      if (typeof globalThis.speechSynthesis === "undefined") return false;
      const u2 = new SpeechSynthesisUtterance(t);
      u2.lang = lang;
      u2.rate = 0.95;
      globalThis.speechSynthesis.cancel();
      globalThis.speechSynthesis.speak(u2);
      return true;
    } catch (e) {
      console.warn("speechSynthesis 不可用", e);
      return false;
    }
  }
  async function requestNotificationPermission() {
    if (!isNative()) return "web";
    try {
      const { LocalNotifications: LocalNotifications2 } = await Promise.resolve().then(() => (init_esm3(), esm_exports3));
      const cur = await LocalNotifications2.checkPermissions();
      if (cur.display === "granted") return "granted";
      const res = await LocalNotifications2.requestPermissions();
      return res.display;
    } catch (e) {
      console.warn("通知权限请求失败", e);
      return "error";
    }
  }
  async function syncDailyReminder(settings, options = {}) {
    if (!isNative()) return { ok: false, message: "浏览器中仅保存设置，不发送系统通知" };
    const promptExact = !!options.promptExact;
    try {
      const { LocalNotifications: LocalNotifications2 } = await Promise.resolve().then(() => (init_esm3(), esm_exports3));
      try {
        await LocalNotifications2.cancel({ notifications: reminderCancelList() });
      } catch {
      }
      if (!settings.reminderOn) return { ok: true, message: "已关闭每日提醒" };
      const { hour, minute } = parseReminderTime(settings.reminderTime);
      const perm = await requestNotificationPermission();
      if (perm !== "granted") {
        return { ok: false, message: "未获得通知权限，请在系统设置中允许“背单词”发送通知" };
      }
      try {
        await LocalNotifications2.createChannel({
          id: REMINDER_CHANNEL_ID,
          name: "每日学习提醒",
          description: "每天定时提醒你回来背单词",
          importance: 4,
          visibility: 1,
          vibration: true,
          lights: true
        });
      } catch (e) {
        console.warn("创建提醒渠道失败，将使用默认渠道", e);
      }
      let exact = false;
      try {
        const st = await LocalNotifications2.checkExactNotificationSetting();
        exact = st?.exact_alarm === "granted";
      } catch {
        exact = true;
      }
      if (!exact && promptExact && typeof LocalNotifications2.changeExactNotificationSetting === "function") {
        try {
          const st = await LocalNotifications2.changeExactNotificationSetting();
          exact = st?.exact_alarm === "granted";
        } catch (e) {
          console.warn("请求精确闹钟权限失败", e);
        }
      }
      const times = buildReminderTimes(hour, minute, REMINDER_WINDOW_DAYS, Date.now());
      const notifications = times.map((date, idx) => ({
        id: REMINDER_BASE_ID + idx,
        title: "背单词",
        body: "今天的单词还在等你，打开 App 学几个吧 📖",
        channelId: REMINDER_CHANNEL_ID,
        autoCancel: true,
        isExactNotification: exact,
        schedule: { at: date.toISOString(), allowWhileIdle: true }
      }));
      const res = await LocalNotifications2.schedule({
        notifications
      });
      const label = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      let suffix = "";
      if (!exact) suffix = "（系统未允许精确闹钟，可能延迟几分钟；可在系统设置中允许“闹钟和提醒”）";
      if (res && res.warning) suffix += `（${res.warning.message || "可能略有延迟"}）`;
      return { ok: true, message: `已设置每日 ${label} 提醒${suffix}`, exact, count: times.length };
    } catch (e) {
      console.warn("设置提醒失败", e);
      return { ok: false, message: "设置提醒失败：" + (e?.message || e) };
    }
  }
  async function exportBackupFile(jsonText, fileName, options = {}) {
    const title = options.title || "背单词备份";
    const text = options.text || "背单词数据备份（可在设置中恢复）";
    const dialogTitle = options.dialogTitle || "导出备份";
    if (isNative()) {
      try {
        const { Filesystem: Filesystem2, Directory: Directory2, Encoding: Encoding2 } = await Promise.resolve().then(() => (init_esm4(), esm_exports4));
        const { Share: Share2 } = await Promise.resolve().then(() => (init_esm5(), esm_exports5));
        await Filesystem2.writeFile({
          path: fileName,
          data: jsonText,
          directory: Directory2.Cache,
          encoding: Encoding2.UTF8
        });
        const uriRes = await Filesystem2.getUri({ directory: Directory2.Cache, path: fileName });
        await Share2.share({
          title,
          text,
          url: uriRes.uri,
          dialogTitle
        });
        return { ok: true };
      } catch (e) {
        console.warn("原生导出失败，尝试浏览器下载", e);
      }
    }
    try {
      const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2e3);
      return { ok: true };
    } catch (e) {
      return { ok: false, message: "导出失败：" + (e?.message || e) };
    }
  }

  // src/dom.js
  function escapeHtml(s2) {
    return String(s2 == null ? "" : s2).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function icon(name, cls = "") {
    const paths = {
      search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
      star: '<path d="M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.6l5.9-.8z"/>',
      more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
      back: '<path d="M15 5l-7 7 7 7"/>',
      speaker: '<path d="M4 9.5v5h3.8L13 18.5V5.5L7.8 9.5H4z"/><path d="M16.3 8.7a4.8 4.8 0 010 6.6"/><path d="M18.7 6.3a8 8 0 010 11.4"/>',
      book: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 18H20"/>',
      layers: '<path d="M12 3.5l8.5 4.6L12 12.7 3.5 8.1 12 3.5z"/><path d="M3.5 12.4L12 17l8.5-4.6"/><path d="M3.5 16.6L12 21.2l8.5-4.6"/>',
      chart: '<path d="M4 20V11"/><path d="M10 20V4"/><path d="M16 20v-6"/><path d="M22 20H2"/>',
      settings: '<path d="M4 6h9"/><path d="M17 6h3"/><path d="M4 12h3"/><path d="M11 12h9"/><path d="M4 18h7"/><path d="M15 18h5"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/>',
      edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z"/><path d="M13.5 7.5l3 3"/>',
      file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
      clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9.5 4V3h5v1"/><path d="M9 10h6M9 14h6"/>',
      keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
      flame: '<path d="M12 3s5 4.5 5 9a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 1.8 1 3 2.5 3C11 8 11 5.5 12 3z"/>',
      clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
      starFill: '<path d="M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.6l5.9-.8z" fill="currentColor"/>',
      restart: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
      moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a7 7 0 1010.5 10.5z"/>',
      auto: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'
    };
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
  }
  var toastTimer = null;
  function showToast(message, duration = 2200) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    root.textContent = message;
    root.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => root.classList.remove("show"), duration);
  }
  var STATUS_LABEL = { new: "新词", learning: "学习中", mastered: "已掌握" };
  function fmtCountdown(ms) {
    const s2 = Math.max(0, Math.ceil(ms / 1e3));
    const m = Math.floor(s2 / 60);
    return `${String(m).padStart(2, "0")}:${String(s2 % 60).padStart(2, "0")}`;
  }

  // src/gestures.js
  function swipeIntent(dx, dy, dtMs) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dtMs)) return null;
    if (dtMs < 0 || dtMs > 900) return null;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (ax < 48) return null;
    if (ax < ay * 1.4) return null;
    return dx < 0 ? "left" : "right";
  }

  // src/theme.js
  function resolveTheme(pref, systemDark) {
    if (pref === "dark") return "dark";
    if (pref === "system") return systemDark ? "dark" : "light";
    return "light";
  }

  // src/persistence.js
  function result(request) {
    return new Promise((resolve2, reject) => {
      request.onsuccess = () => resolve2(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function openSnapshots() {
    const request = indexedDB.open("wordReciter", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("snapshots");
    const db = await result(request);
    db.onversionchange = () => db.close();
    const store = db.transaction("snapshots").objectStore("snapshots");
    const [head, entries] = await Promise.all([result(store.get("head")), result(store.count())]);
    const fresh = entries === 0;
    let slot = head === 0 ? 0 : 1;
    const dirty = [true, true];
    async function read(index) {
      const s2 = db.transaction("snapshots").objectStore("snapshots");
      const [data, words] = await Promise.all([
        result(s2.get("data" + index)),
        result(s2.get("words" + index))
      ]);
      if (data === void 0 && words === void 0) return null;
      return { ...data, words };
    }
    async function load() {
      const raw = fresh ? localStorage.getItem(STORAGE_KEY) : await read(slot);
      if (fresh && raw === null) return { state: null };
      try {
        if (!fresh && head !== 0 && head !== 1) throw new Error("存档索引损坏");
        return { state: readSnapshot(raw) };
      } catch (error) {
        const previous = fresh ? null : await read(1 - slot);
        let fallback = null;
        if (previous) {
          try {
            fallback = readSnapshot(previous);
          } catch {
          }
        }
        return { error, raw, fallback };
      }
    }
    let tail = Promise.resolve();
    function save(state2, catalogChanged = true, recovering = false) {
      const write = async () => {
        if (catalogChanged) dirty.fill(true);
        const next = recovering ? slot : 1 - slot;
        const tx = db.transaction("snapshots", "readwrite");
        const done = new Promise((resolve2, reject) => {
          tx.oncomplete = resolve2;
          tx.onabort = () => reject(tx.error || new Error("存档事务已取消"));
        });
        const s2 = tx.objectStore("snapshots");
        const { words, ...data } = state2;
        try {
          if (recovering && !fresh) {
            s2.put(recovering.raw, "damaged");
          }
          if (dirty[next]) s2.put(words, "words" + next);
          s2.put(data, "data" + next);
          s2.put(next, "head");
        } catch (err) {
          tx.abort();
          await done.catch(() => {
          });
          throw err;
        }
        await done;
        dirty[next] = false;
        slot = next;
      };
      const pending = tail.then(write);
      tail = pending.catch(() => {
      });
      return pending;
    }
    return { load, save };
  }

  // src/recovery.js
  function showRecovery(problem, snapshots2) {
    console.error("读取本地存档失败", problem.error);
    const view = document.getElementById("view");
    view.innerHTML = `<section class="state-card">
    <h2>无法读取学习存档</h2>
    <p>原始数据未被覆盖。请重试，或选择可用的备份。</p>
    <div class="state-actions col">
      <button id="retry-read" class="btn-primary">重新读取</button>
      ${problem.fallback ? '<button id="recover-last" class="btn-soft">恢复上一份存档</button>' : ""}
      ${problem.raw != null ? '<button id="export-raw" class="btn-soft">导出异常原件</button>' : ""}
      ${snapshots2 ? '<label class="btn-soft">导入 JSON 备份<input hidden type="file" id="recover-file" accept=".json"></label>' : ""}
    </div></section>`;
    view.querySelector("#retry-read").onclick = () => location.reload();
    const raw = view.querySelector("#export-raw");
    if (raw) raw.onclick = async () => {
      const text = typeof problem.raw === "string" ? problem.raw : JSON.stringify(problem.raw);
      const res = await exportBackupFile(text, "wordapp-damaged.json");
      if (!res.ok) showToast(res.message || "导出失败");
    };
    async function recover(next) {
      if (!window.confirm("确定恢复这份存档？共 " + next.words.length + " 个单词。")) return;
      try {
        await snapshots2.save(next, true, problem);
        location.reload();
      } catch {
        showToast("恢复失败，请检查存储空间后重试");
      }
    }
    const last = view.querySelector("#recover-last");
    if (last) last.onclick = () => recover(problem.fallback);
    const file = view.querySelector("#recover-file");
    if (file) file.onchange = async () => {
      if (!file.files.length) return;
      try {
        await recover(readSnapshot(await file.files[0].text()));
      } catch {
        showToast("无法识别备份文件");
      }
      file.value = "";
    };
  }

  // src/views.js
  function fmtTotal(today, kind, settings) {
    const unlimited = kind === "new" ? settings.dailyNewUnlimited : settings.dailyReviewUnlimited;
    if (unlimited) return "不限";
    return kind === "new" ? today.totalNew : today.totalReview;
  }
  function relativeTag(progress, now) {
    if (!progress || !progress.lastReviewAt) return "复习";
    const days = Math.round((startOfDay(now) - startOfDay(progress.lastReviewAt)) / DAY_MS);
    if (days <= 0) return "今天学过";
    if (days === 1) return "昨天学过";
    return `${days} 天前学过`;
  }
  function renderTabbar(ui2) {
    const tabs = [
      { screen: "learn", icon: "book", label: "学习" },
      { screen: "decks", icon: "layers", label: "词库" },
      { screen: "stats", icon: "chart", label: "统计" },
      { screen: "settings", icon: "settings", label: "设置" }
    ];
    return tabs.map(
      (t) => `<button class="tab ${ui2.screen === t.screen ? "active" : ""}" data-action="nav" data-screen="${t.screen}">
        ${icon(t.icon)}<span>${t.label}</span></button>`
    ).join("");
  }
  function learnCard(state2, item, now, flipped) {
    const word = state2.words.find((w) => w.id === item.wordId);
    if (!word) return "";
    const p = state2.progress[word.id];
    const tag = item.verify ? "延迟复测" : item.retry ? "组内重学" : item.type === "new" ? "新词" : relativeTag(p, now);
    const meaning = word.meaning || "（暂无释义，可在词库中补全）";
    return `
  <div class="card-stage">
    <div id="card" class="card ${flipped ? "flipped" : ""}">
      <div class="card-inner">
        <div class="card-face card-front">
          <div class="card-top">
            <span class="due-tag">${escapeHtml(tag)}</span>
            ${item.retry ? "" : `<button class="easy-btn" data-action="easy" data-qid="${item.qid}">标记为太简单</button>`}
          </div>
          <div class="front-main">
            <div class="word-main">${escapeHtml(word.word)}</div>
            <div class="phonetic-row">
              <span class="phonetic">${escapeHtml(word.phonetic || "—")}</span>
              <button class="speak-btn" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
          </div>
          <div class="card-hint">
            <div class="hint-main">尝试回想释义</div>
            <div class="hint-sub">点击空白处查看提示</div>
          </div>
        </div>
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">${escapeHtml(tag)}</span>
            ${item.retry ? "" : `<button class="easy-btn" data-action="easy" data-qid="${item.qid}">标记为太简单</button>`}
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ""}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || "暂无")}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || "暂无")}</span></div>
            </div>
            ${word.example ? `<div class="example"><span class="example-tag">例句</span>${escapeHtml(word.example)}</div>` : ""}
          </div>
          <div class="back-hint">点击空白处返回</div>
        </div>
      </div>
    </div>
  </div>`;
  }
  function learnStatsBar(state2) {
    const t = state2.today;
    const s2 = state2.settings;
    return `
  <div class="stats-bar${canUndo(state2) ? " has-undo" : ""}">
    <div class="stat-cell"><span>今日复习</span><b>${t.doneReview}/${fmtTotal(t, "review", s2)}</b></div>
    <div class="stat-cell"><span>今日新词</span><b>${t.doneNew}/${fmtTotal(t, "new", s2)}</b></div>
    <div class="stat-cell"><span>学习时间</span><b id="stat-time">${Math.floor((t.seconds || 0) / 60)} min</b></div>
    ${canUndo(state2) ? '<button class="undo-btn" type="button" data-action="undo-answer" aria-label="撤销上次作答">撤销</button>' : ""}
    <button class="stat-cell stat-reset" type="button" data-action="open-restart" aria-label="重新开始学习"><span>重新开始</span><b>${icon("restart")}</b></button>
  </div>`;
  }
  function holdCard(state2, word) {
    const meaning = word.meaning || "（暂无释义，可在词库中补全）";
    return `
  <div class="card-stage">
    <div id="card" class="card flipped hold-card">
      <div class="card-inner">
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">不认识 · 稍后再学</span>
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ""}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || "暂无")}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || "暂无")}</span></div>
            </div>
            ${word.example ? `<div class="example"><span class="example-tag">例句</span>${escapeHtml(word.example)}</div>` : ""}
          </div>
        </div>
      </div>
    </div>
  </div>`;
  }
  function peekCard(word, idx, total) {
    const meaning = word.meaning || "（暂无释义，可在词库中补全）";
    const isLatest = idx === total - 1;
    return `
  <div class="card-stage">
    <div id="card" class="card flipped peek-card">
      <div class="card-inner">
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">${isLatest ? "回看 · 上一个单词" : "回看 · 更早的单词"}</span>
            <span class="peek-count">往回第 ${total - idx} / ${total}</span>
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ""}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || "暂无")}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || "暂无")}</span></div>
            </div>
            ${word.example ? `<div class="example"><span class="example-tag">例句</span>${escapeHtml(word.example)}</div>` : ""}
          </div>
          <div class="back-hint">正在回看，不会改变学习进度</div>
        </div>
      </div>
    </div>
  </div>`;
  }
  function swipeHint(ui2) {
    return ui2.history && ui2.history.length ? `<p class="swipe-hint">右滑可回看上一个单词</p>` : "";
  }
  function groupWordIds(today, group) {
    const ids = [];
    for (const it of today && today.queue || []) {
      if (it && it.group === group && !ids.includes(it.wordId)) ids.push(it.wordId);
    }
    return ids;
  }
  function renderGroupSummary(state2, ui2, group) {
    const words = groupWordIds(state2.today, group).map((id) => state2.words.find((w) => w.id === id)).filter(Boolean);
    const hasNext = (state2.today.queue || []).some(
      (it) => it && !it.done && Number.isFinite(it.group) && it.group > group && !it.verify
    );
    const masked = !!ui2.summaryMasked;
    const rows = words.map((w) => {
      const meaning = (w.meaning || "暂无释义").replace(/\n/g, "；");
      return `
      <div class="summary-row">
        <div class="summary-info">
          <div class="summary-word">${escapeHtml(w.word)}</div>
          <div class="summary-meaning${masked ? " masked" : ""}">${escapeHtml(meaning)}</div>
        </div>
        <button class="summary-speak" data-action="speak" data-text="${escapeHtml(w.word)}" aria-label="发音">${icon("speaker")}</button>
      </div>`;
    }).join("");
    return `
  <div class="summary-page">
    <div class="summary-head">
      <div class="summary-title">单词小结</div>
      <div class="summary-head-actions">
        <button class="summary-mask-btn" data-action="open-restart">重新开始</button>
        <button class="summary-mask-btn" data-action="toggle-summary-mask">${masked ? "显示释义" : "遮挡设置"}</button>
      </div>
    </div>
    ${canUndo(state2) ? '<button class="undo-btn" type="button" data-action="undo-answer">撤销上次作答</button>' : ""}
    <div class="summary-list">${rows}</div>
    <div class="summary-footer">
      <button class="btn-primary full summary-next" data-action="next-group">${hasNext ? "下一组" : state2.today.queue.some((it) => it.verify && !it.done) ? "继续复测" : "完成学习"}</button>
    </div>
  </div>`;
  }
  function renderLearn(state2, ui2, ctx) {
    const now = ctx.now;
    const t = state2.today;
    const deck = activeDeck(state2);
    const item = ctx.item;
    const settings = state2.settings;
    if (t.summaryGroup == null && ui2.peek && Array.isArray(ui2.history) && ui2.history.length) {
      const raw = Number(ui2.peek.index);
      const idx = Number.isFinite(raw) ? Math.max(0, Math.min(ui2.history.length - 1, Math.floor(raw))) : ui2.history.length - 1;
      const peekWord = state2.words.find((w) => w.id === ui2.history[idx]);
      if (peekWord) {
        return `<div class="learn-page peek-page">${learnStatsBar(state2)}${peekCard(peekWord, idx, ui2.history.length)}
        <button class="btn-primary full peek-back-btn" data-action="back-to-learning">返回继续学习</button>
        <p class="reveal-tip">右滑查看更早的单词 · 左滑回到当前学习</p>
      </div>`;
      }
    }
    if (ui2.hold) {
      const holdWord = state2.words.find((w) => w.id === ui2.hold.wordId);
      if (holdWord) {
        return `<div class="learn-page">${learnStatsBar(state2)}${holdCard(state2, holdWord)}
        <button class="btn-primary full next-card-btn" data-action="next-card">下一个</button>
        <p class="reveal-tip">本组末尾再学，答对后约 10 分钟复测，跨日则明天复习</p>
        ${swipeHint(ui2)}
      </div>`;
      }
    }
    if (t.summaryGroup != null) {
      return `<div class="learn-page summary-learn">${renderGroupSummary(state2, ui2, t.summaryGroup)}</div>`;
    }
    let body = "";
    if (item) {
      const reveal = ui2.reveal && ui2.reveal.qid === item.qid ? ui2.reveal : null;
      body = `${learnCard(state2, item, now, ctx.flipped || Boolean(reveal))}
      <div class="answer-row">
        <button class="btn-unknown${reveal && reveal.choice === "unknown" ? " chosen" : ""}" data-action="answer" data-value="unknown" data-qid="${item.qid}">不认识</button>
        <button class="btn-know${reveal && reveal.choice === "know" ? " chosen" : ""}" data-action="answer" data-value="know" data-qid="${item.qid}">我认识</button>
      </div>
      ${reveal ? `<p class="reveal-tip">释义和例句已显示：先确认自己是否真的认识，再点下面的按钮（点错可改选）</p>` : ""}
      ${swipeHint(ui2)}`;
    } else {
      const pending = pendingItems(t);
      if (pending.length) {
        const nextAt = nextRetryAt(t);
        body = `
      <div class="state-card">
        <div class="state-emoji">⏳</div>
        <h2>稍等片刻再来</h2>
        <p>还有 <b>${pending.length}</b> 个词待复测，下一次将在<br><b id="wait-countdown" class="countdown">${fmtCountdown((nextAt || now) - now)}</b> 后重新出现</p>
        <div class="state-actions col">
          <button class="btn-soft" data-action="drop-retries">跳过本次复测，明天复习</button>
          <button class="btn-ghost" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
        <p class="tiny">可以先离开，稍后回到学习页继续</p>
      </div>`;
      } else if (!deck || deckStatusCounts(state2, deck.id).total === 0) {
        body = `
      <div class="state-card">
        <div class="state-emoji">📚</div>
        <h2>${deck ? "当前词库还是空的" : "还没有词库"}</h2>
        <p>${deck ? "添加几个单词，或者粘贴 / 导入一份词表开始吧。" : "先新建一个词库，或导入一份词表。"}</p>
        <div class="state-actions col">
          <button class="btn-primary" data-action="open-add">添加 / 导入单词</button>
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
      } else if (t.studied.length > 0 || t.doneNew > 0 || t.doneReview > 0) {
        body = `
      <div class="state-card complete">
        <div class="state-emoji">🎉</div>
        <h2>今日任务完成</h2>
        <p class="complete-deck">${escapeHtml(deck.name)}</p>
        <div class="complete-stats">
          <div><span>今日复习</span><b>${t.doneReview}<small>/${fmtTotal(t, "review", settings)}</small></b></div>
          <div><span>今日新词</span><b>${t.doneNew}<small>/${fmtTotal(t, "new", settings)}</small></b></div>
          <div><span>学习时间</span><b>${Math.floor((t.seconds || 0) / 60)}<small> min</small></b></div>
        </div>
        <div class="state-actions col">
          <button class="btn-primary" data-action="next-day">下一天</button>
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
        <p class="tiny">把日期调到第二天：今日计数清零，到期复习和下一批新词会重新排入</p>
      </div>`;
      } else {
        body = `
      <div class="state-card">
        <div class="state-emoji">🌿</div>
        <h2>今天没有需要学习的单词</h2>
        <p>可能今日新词 / 复习数量设为 0，或者当前词库没有到期需要复习的单词。</p>
        <div class="state-actions col">
          <button class="btn-primary" data-action="open-plan">调整今日计划</button>
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
      }
    }
    return `<div class="learn-page">${learnStatsBar(state2)}${body}</div>`;
  }
  function renderWordList(state2, ui2) {
    const deck = activeDeck(state2);
    if (!deck) return "";
    const q = (ui2.deckQuery || "").trim().toLowerCase();
    let words = state2.words.filter((w) => w.deckId === deck.id);
    if (ui2.deckStatus && ui2.deckStatus !== "all") {
      if (ui2.deckStatus === "easy") {
        words = words.filter((w) => state2.progress[w.id] && state2.progress[w.id].easy);
      } else {
        words = words.filter((w) => wordStatus(state2.progress[w.id]) === ui2.deckStatus);
      }
    }
    if (ui2.starOnly) words = words.filter((w) => w.starred);
    if (q) {
      words = words.filter(
        (w) => w.word.toLowerCase().includes(q) || (w.meaning || "").toLowerCase().includes(q)
      );
    }
    if (!words.length) {
      return `<div class="list-empty">没有符合条件的单词${q ? `（搜索：“${escapeHtml(ui2.deckQuery)}”）` : ""}</div>`;
    }
    const total = words.length;
    const limit = Math.max(20, Number(ui2.deckLimit) || 60);
    const shown = words.slice(0, limit);
    const more = total > shown.length ? `<button class="btn-soft full load-more-words" data-action="load-more-words">显示更多（还有 ${total - shown.length} 个）</button>` : "";
    return shown.map((w) => {
      const st = wordStatus(state2.progress[w.id]);
      const isEasy = !!(state2.progress[w.id] && state2.progress[w.id].easy);
      const meaning = w.meaning ? escapeHtml(w.meaning.replace(/\n/g, " / ")) : '<span class="pending">待补全释义</span>';
      return `
      <div class="word-row">
        <div class="word-info">
          <div class="word-line">
            <span class="word-text">${escapeHtml(w.word)}</span>
            <span class="status-pill ${st}">${STATUS_LABEL[st]}</span>
            ${isEasy ? '<span class="status-pill easy">太简单</span>' : ""}
          </div>
          <div class="word-sub">${w.phonetic ? `<span class="ph">${escapeHtml(w.phonetic)}</span>` : ""}${meaning}</div>
        </div>
        <div class="word-actions">
          <button class="icon-btn small ${w.starred ? "starred" : ""}" data-action="toggle-star" data-word-id="${w.id}" title="星标">${icon(w.starred ? "starFill" : "star")}</button>
          <button class="icon-btn small" data-action="word-edit" data-word-id="${w.id}" title="编辑">${icon("edit")}</button>
          <button class="icon-btn small danger" data-action="word-delete" data-word-id="${w.id}" title="删除">${icon("trash")}</button>
        </div>
      </div>`;
    }).join("") + more;
  }
  function renderDecks(state2, ui2) {
    if (!state2.decks.length) {
      return `
    <div class="state-card">
      <div class="state-emoji">📚</div>
      <h2>还没有词库</h2>
      <p>新建一个空词库，或者导入一份词表。</p>
      <div class="state-actions col">
        <button class="btn-primary" data-action="deck-new">新建词库</button>
        <button class="btn-soft" data-action="open-import">导入他人词库</button>
        <button class="btn-ghost" data-action="open-add">手动添加单词</button>
      </div>
    </div>`;
    }
    const deck = activeDeck(state2);
    const counts = deckStatusCounts(state2, deck.id);
    const learned = counts.total - counts.new;
    const chips = state2.decks.map(
      (d) => `<button class="deck-chip ${d.id === deck.id ? "active" : ""}" data-action="select-deck" data-deck-id="${d.id}">
        ${d.id === deck.id ? '<span class="chip-dot"></span>' : ""}${escapeHtml(d.name)}<small>${state2.words.filter((w) => w.deckId === d.id).length}</small></button>`
    ).join("");
    const status = ui2.deckStatus || "all";
    const statusChips = [
      ["all", "全部"],
      ["new", "新词"],
      ["learning", "学习中"],
      ["mastered", "已掌握"],
      ["easy", "太简单"]
    ].map(
      ([v, label]) => `<button class="filter-chip ${status === v ? "active" : ""}" data-action="deck-status" data-value="${v}">${label}</button>`
    ).join("");
    return `
  <div class="decks-page">
    <div class="deck-chips">${chips}<button class="deck-chip add-chip" data-action="deck-new">＋ 新建</button></div>
    <div class="deck-toolbar">
      <div class="deck-heading">
        <div class="deck-name">${escapeHtml(deck.name)}</div>
        <div class="deck-meta">共 ${counts.total} 词 · 已学 ${learned}</div>
      </div>
      <div class="deck-stats">
        <div class="deck-stat"><b>${counts.total}</b><span>总词数</span></div>
        <div class="deck-stat"><b>${learned}</b><span>已学</span></div>
        <div class="deck-stat"><b>${counts.learning}</b><span>学习中</span></div>
        <div class="deck-stat"><b>${counts.mastered}</b><span>已掌握</span></div>
        <div class="deck-stat"><b>${counts.easy}</b><span>太简单</span></div>
      </div>
      <div class="deck-actions">
        <button class="deck-action primary" data-action="open-add">＋ 添加</button>
        <button class="deck-action" data-action="open-import">导入词库</button>
        <button class="deck-action" data-action="deck-export" data-deck-id="${deck.id}" ${counts.total ? "" : "disabled"}>导出词库</button>
        <button class="deck-action" data-action="deck-rename" data-deck-id="${deck.id}">重命名</button>
        <button class="deck-action danger" data-action="deck-delete" data-deck-id="${deck.id}">删除</button>
      </div>
      <div class="search-box">
        ${icon("search")}
        <input id="deck-search" type="search" placeholder="搜索单词或释义" value="${escapeHtml(ui2.deckQuery || "")}" autocomplete="off" autocapitalize="off" spellcheck="false">
      </div>
      <div class="filter-row">
        ${statusChips}
        <button class="filter-chip star-chip ${ui2.starOnly ? "active" : ""}" data-action="filter-star">★ 星标</button>
      </div>
    </div>
    <div id="word-list" class="word-list">${renderWordList(state2, ui2)}</div>
  </div>`;
  }
  function importPreviewHtml(state2, ui2) {
    const p = ui2.importPreview;
    if (!p) return "";
    if (p.backup) {
      const data = p.data || {};
      return `
    <div class="preview-card">
      <div class="preview-title">📦 检测到完整备份文件</div>
      <p class="preview-note">包含 ${(data.decks || []).length} 个词库、${(data.words || []).length} 个单词。恢复会<strong>覆盖当前全部数据</strong>。</p>
      <div class="preview-actions">
        <button class="btn-danger" data-action="import-backup">覆盖并恢复备份</button>
        <button class="btn-soft" data-action="import-cancel">取消</button>
      </div>
    </div>`;
    }
    const parsed = p.parsed;
    const words = p.words || [];
    const mappingHtml = parsed && parsed.rows ? `<div class="mapping-grid">${FIELDS.map((f2) => {
      const sel = (v) => `<option value="${v}" ${parsed.mapping[f2] === v ? "selected" : ""}>${v === -1 ? "不使用" : `列 ${v + 1}${parsed.headers && parsed.headers[v] ? " · " + escapeHtml(parsed.headers[v]) : ""}`}</option>`;
      const opts = [];
      if (f2 !== "word") opts.push(sel(-1));
      for (let i = 0; i < parsed.columns; i++) opts.push(sel(i));
      return `<label class="mapping-item"><span>${FIELD_LABELS[f2]}</span><select data-change="mapping" data-field="${f2}">${opts.join("")}</select></label>`;
    }).join("")}</div>` : "";
    const rows8 = words.slice(0, 8);
    const isShared = !!p.sharedDeck || p.format === "deck";
    const previewTable = rows8.length ? `<div class="table-wrap"><table class="preview-table">
        <thead><tr><th>单词</th><th>音标</th><th>释义</th><th>例句</th></tr></thead>
        <tbody>${rows8.map(
      (w) => `<tr><td><b>${escapeHtml(w.word)}</b></td><td>${escapeHtml(w.phonetic || "—")}</td><td>${escapeHtml(w.meaning || "（待补全）")}</td><td>${escapeHtml(w.example || "—")}</td></tr>`
    ).join("")}</tbody>
      </table></div>` : "";
    const summary = `共 ${p.totalRows != null ? p.totalRows : words.length + (p.duplicates || 0) + (p.emptySkipped || 0)} 行，去重后 <b>${words.length}</b> 条${p.duplicates ? `，重复 ${p.duplicates} 条` : ""}${p.emptySkipped ? `，跳过空行 ${p.emptySkipped}` : ""}`;
    return `
  <div class="preview-card">
    <div class="preview-title">${isShared ? "🎁 他人分享的词库" : "导入预览"}</div>
    ${isShared ? '<p class="preview-note">将作为新词库导入，只包含词库内容（不含对方的学习进度）；你现有的词库和学习进度不受影响。</p>' : ""}
    <label class="field-label">新词库名称</label>
    <input id="import-deck-name" class="text-input" type="text" maxlength="40" value="${escapeHtml(ui2.importDeckName || "")}" placeholder="给新词库起个名字">
    ${mappingHtml}
    <div class="preview-summary">${summary}</div>
    ${previewTable}
    ${rows8.length ? `<div class="tiny">仅预览前 ${rows8.length} 条</div>` : '<div class="list-empty">没有可导入的单词</div>'}
    <div class="preview-actions">
      <button class="btn-primary" data-action="import-confirm" ${words.length ? "" : "disabled"}>存为新词库（${words.length} 词）</button>
      <button class="btn-soft" data-action="import-cancel">放弃</button>
    </div>
  </div>`;
  }
  function renderImportPreview(state2, ui2) {
    return importPreviewHtml(state2, ui2);
  }
  function renderAdd(state2, ui2) {
    const tab = ui2.addTab || "manual";
    const tabs = [
      ["manual", "手动添加", "keyboard"],
      ["paste", "粘贴文本", "clipboard"],
      ["file", "文件导入", "file"]
    ].map(
      ([v, label, ic]) => `<button class="add-tab ${tab === v ? "active" : ""}" data-action="add-tab" data-value="${v}">${icon(ic)}<span>${label}</span></button>`
    ).join("");
    let content = "";
    if (tab === "manual") {
      const draft = ui2.manualDraft || { word: "", phonetic: "", meaning: "", example: "" };
      const deckId = ui2.manualDeckId && state2.decks.some((d) => d.id === ui2.manualDeckId) ? ui2.manualDeckId : state2.settings.activeDeckId || state2.decks[0]?.id || "";
      const options = state2.decks.map((d) => `<option value="${d.id}" ${d.id === deckId ? "selected" : ""}>${escapeHtml(d.name)}</option>`).join("");
      const lookupStatus = ui2.manualLookup && ui2.manualLookup.status ? ui2.manualLookup.status : "";
      content = `
    <div class="form-card">
      ${state2.decks.length ? "" : `<div class="inline-warn">还没有词库，<button class="text-btn" data-action="deck-new">先新建一个词库</button></div>`}
      <label class="field-label">目标词库</label>
      <select id="manual-deck" class="select" data-change="manual-deck" ${state2.decks.length ? "" : "disabled"}>
        ${options || '<option value="">（暂无词库）</option>'}
      </select>
      <label class="field-label">单词 <span class="req">*</span></label>
      <input id="manual-word" class="text-input" type="text" value="${escapeHtml(draft.word)}" placeholder="输入英文单词，自动补全音标和释义" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div id="lookup-status" class="lookup-status ${lookupStatus ? "show" : ""}">${escapeHtml(lookupStatus)}</div>
      <label class="field-label">音标</label>
      <input id="manual-phonetic" class="text-input" type="text" value="${escapeHtml(draft.phonetic)}" placeholder="如 /əˈbændən/，留空可自动补全">
      <label class="field-label">释义</label>
      <textarea id="manual-meaning" class="textarea" rows="3" placeholder="中文释义，留空可自动补全">${escapeHtml(draft.meaning)}</textarea>
      <label class="field-label">例句</label>
      <textarea id="manual-example" class="textarea" rows="2" placeholder="可选">${escapeHtml(draft.example)}</textarea>
      <div class="form-actions">
        <button class="btn-primary full" data-action="manual-save">${icon("plus")} 保存并添加下一个</button>
      </div>
      <p class="tiny">保存后会清空表单，方便连续添加下一个单词。</p>
    </div>`;
    } else if (tab === "paste") {
      content = `
    <div class="form-card">
      <label class="field-label">粘贴词表</label>
      <textarea id="paste-text" class="textarea import-textarea" placeholder="示例：
abandon	/əˈbændən/	v. 放弃；抛弃	He decided to abandon the plan.
ability	/əˈbɪləti/	n. 能力；才能
也可以每行一个单词；或粘贴 Markdown 表格。">${escapeHtml(ui2.pasteText || "")}</textarea>
      <div class="btn-row">
        <button class="btn-primary" data-action="import-parse">解析并预览</button>
        <button class="btn-soft" data-action="import-clear">清空</button>
      </div>
      <p class="tiny">自动识别 Tab、逗号、分号、竖线分隔与表头；列映射可在预览中调整。</p>
    </div>
    <div id="import-preview">${importPreviewHtml(state2, ui2)}</div>`;
    } else {
      content = `
    <div class="form-card">
      <div class="file-picker-box">
        <div class="file-emoji">📄</div>
        <div>
          <div class="file-title">选择 CSV / TSV / TXT / JSON 文件</div>
          <div class="tiny">UTF-8 编码。JSON 支持单词数组、{ name, words }、他人分享的词库文件或完整备份文件。</div>
        </div>
        <label class="btn-soft file-btn">选择文件<input type="file" id="import-file" accept=".csv,.tsv,.txt,.json,application/json,text/plain" hidden></label>
      </div>
      ${ui2.importFileName ? `<p class="tiny">已选择：${escapeHtml(ui2.importFileName)}</p>` : ""}
    </div>
    <div id="import-preview">${importPreviewHtml(state2, ui2)}</div>`;
    }
    return `<div class="add-page">
    <div class="add-head">
      <button class="add-back" data-action="nav" data-screen="decks">${icon("back")}<span>返回词库</span></button>
      <div class="add-title">添加 / 导入单词</div>
    </div>
    <div class="add-tabs">${tabs}</div>${content}</div>`;
  }
  function renderStats(state2, ui2, ctx) {
    const deck = activeDeck(state2);
    const counts = deck ? deckStatusCounts(state2, deck.id) : { total: 0, new: 0, learning: 0, mastered: 0, easy: 0 };
    const learned = counts.total - counts.new;
    const forecast = forecast7(state2, ctx.now);
    const max = Math.max(1, ...forecast.map((f2) => f2.count));
    const bars = forecast.map(
      (f2) => `<div class="bar-col">
        <div class="bar-count">${f2.count}</div>
        <div class="bar-track"><div class="bar-fill" style="height:${f2.count ? Math.max(6, Math.round(f2.count / max * 100)) : 0}%"></div></div>
        <div class="bar-label">${f2.label}</div>
      </div>`
    ).join("");
    const today = state2.today;
    return `
  <div class="stats-page">
    <div class="stat-grid">
      <div class="mini-card"><span>词库总词数</span><b>${counts.total}</b><small>${deck ? escapeHtml(deck.name) : "未选择词库"}</small></div>
      <div class="mini-card"><span>已学</span><b>${learned}</b><small>作过答的单词</small></div>
      <div class="mini-card"><span>已掌握</span><b>${counts.mastered}</b><small>间隔 ≥ 21 天或毕业</small></div>
      <div class="mini-card"><span>累计作答</span><b>${state2.stats.totalAnswered || 0}</b><small>所有词库合计</small></div>
      <div class="mini-card"><span>连续学习天数</span><b>${state2.stats.streakDays || 0}<em> 天</em></b><small>保持每日学习</small></div>
      <div class="mini-card"><span>今日学习时间</span><b>${Math.floor((today.seconds || 0) / 60)}<em> 分钟</em></b><small>学习页停留计时</small></div>
    </div>
    <div class="chart-card">
      <h3>未来 7 天待复习量 <small>${deck ? escapeHtml(deck.name) : ""}</small></h3>
      <div class="bars">${bars}</div>
      <p class="tiny">第 1 天含今日到期与逾期单词；柱高为相对数量。</p>
    </div>
  </div>`;
  }
  function renderSettings(state2, ui2) {
    const s2 = state2.settings;
    const t = state2.today;
    const themeKey = s2.theme === "dark" || s2.theme === "system" ? s2.theme : "light";
    const themeOptions = [
      ["light", "sun", "浅色"],
      ["dark", "moon", "深色"],
      ["system", "auto", "跟随系统"]
    ].map(
      ([v, ic, label]) => `<button class="theme-option ${themeKey === v ? "active" : ""}" type="button" data-action="set-theme" data-theme-value="${v}">${icon(ic)}<span>${label}</span></button>`
    ).join("");
    return `
  <div class="settings-page">
    <div class="setting-card">
      <h3>外观主题</h3>
      <div class="theme-options">${themeOptions}</div>
      <p class="tiny">浅色与深色主题立即生效；选择“跟随系统”会随手机的深色模式自动切换。</p>
    </div>
    <div class="setting-card">
      <h3>今日计划</h3>
      <div class="plan-row">
        <label for="set-new">每日新词数</label>
        <div class="plan-input">
          <input id="set-new" class="num-input" type="number" min="0" step="1" inputmode="numeric" data-setting="dailyNew" value="${s2.dailyNew}" ${s2.dailyNewUnlimited ? "disabled" : ""}>
          <label class="check"><input type="checkbox" data-setting="dailyNewUnlimited" ${s2.dailyNewUnlimited ? "checked" : ""}><span>不限</span></label>
        </div>
      </div>
      <div class="plan-row">
        <label for="set-review">每日复习数</label>
        <div class="plan-input">
          <input id="set-review" class="num-input" type="number" min="0" step="1" inputmode="numeric" data-setting="dailyReview" value="${s2.dailyReview}" ${s2.dailyReviewUnlimited ? "disabled" : ""}>
          <label class="check"><input type="checkbox" data-setting="dailyReviewUnlimited" ${s2.dailyReviewUnlimited ? "checked" : ""}><span>不限</span></label>
        </div>
      </div>
      <div class="plan-row">
        <label for="set-group">每组单词数</label>
        <div class="plan-input">
          <input id="set-group" class="num-input" type="number" min="1" max="100" step="1" inputmode="numeric" data-setting="groupSize" value="${s2.groupSize}">
        </div>
      </div>
      <p class="tiny">修改后立即按新数量重排今日队列，已学进度不会丢失；0 表示今天不做该类。</p>
      <div class="debug-line tiny">今日：复习 ${t.doneReview}/${s2.dailyReviewUnlimited ? "不限" : t.totalReview} · 新词 ${t.doneNew}/${s2.dailyNewUnlimited ? "不限" : t.totalNew}</div>
    </div>

    <div class="setting-card">
      <h3>每日提醒</h3>
      <div class="plan-row">
        <label for="set-reminder-on">开启每日提醒</label>
        <label class="switch"><input id="set-reminder-on" type="checkbox" data-setting="reminderOn" ${s2.reminderOn ? "checked" : ""}><span class="slider"></span></label>
      </div>
      <div class="plan-row">
        <label for="set-reminder-time">提醒时间</label>
        <input id="set-reminder-time" class="time-input" type="time" data-setting="reminderTime" value="${escapeHtml(s2.reminderTime)}" ${s2.reminderOn ? "" : "disabled"}>
      </div>
      <div id="reminder-status" class="tiny reminder-status">${escapeHtml(ui2.reminderStatus || "")}</div>
      <div class="btn-row">
        <button class="btn-soft" data-action="fix-reminder">检查 / 修复提醒</button>
      </div>
      <p class="tiny">本地通知，不依赖服务器；Android 13+ 首次开启会请求通知权限。若提醒经常不准时：请在系统设置中允许本应用通知、允许“闹钟和提醒”（精确闹钟），并关闭本应用的电池优化 / 省电限制，允许后台运行与自启动。</p>
    </div>

    <div class="setting-card">
      <h3>今日队列</h3>
      <p class="tiny">如果队列出现异常，可以清空今日计数并按当前每日数量重新排队（学习进度保留）。</p>
      <div class="btn-row">
        <button class="btn-soft" data-action="rebuild-today">重建今日队列</button>
        <button class="btn-soft" data-action="advance-reviews">提前复习已学词</button>
      </div>
      <p class="tiny">「提前复习已学词」会把已学单词（含今天刚学的）直接排进今天的复习队列，用来提前练复习。</p>
    </div>

    <div class="setting-card">
      <h3>数据与备份</h3>
      <div class="btn-row">
        <button class="btn-soft" data-action="export-backup">导出备份（JSON）</button>
        <button class="btn-soft" data-action="restore-backup">恢复备份</button>
      </div>
      <input type="file" id="restore-file" accept=".json,application/json" hidden>
      <p class="tiny">备份包含词库、学习进度、设置与统计；恢复时会覆盖当前全部数据（会再次确认）。</p>
    </div>

    <div class="setting-card about">
      <h3>关于</h3>
      <p class="tiny">背单词 v2.0.1 · 单机离线可用 · 数据仅保存在本机</p>
      <p class="tiny">离线词表来自 ECDICT（MIT 许可）；例句来自有道词典公开接口并在构建期打包；在线查词兜底来自 dictionaryapi.dev。</p>
    </div>
  </div>`;
  }
  function renderSearchResults(state2, ui2) {
    const deck = activeDeck(state2);
    if (!deck) return '<div class="list-empty">还没有词库</div>';
    const q = (ui2.searchQuery || "").trim().toLowerCase();
    if (!q) return '<div class="list-empty">输入单词或中文释义搜索当前词库</div>';
    const words = state2.words.filter(
      (w) => w.deckId === deck.id && (w.word.toLowerCase().includes(q) || (w.meaning || "").toLowerCase().includes(q))
    ).slice(0, 30);
    if (!words.length) return '<div class="list-empty">没有找到匹配的单词</div>';
    return words.map(
      (w) => `<button class="search-row" data-action="search-result" data-word-id="${w.id}">
        <span class="search-word">${escapeHtml(w.word)}</span>
        <span class="search-meaning">${escapeHtml((w.meaning || "待补全").replace(/\n/g, " / "))}</span>
      </button>`
    ).join("");
  }
  function planFields(s2) {
    return `
    <div class="plan-row">
      <label>每日新词数</label>
      <div class="plan-input">
        <input id="plan-new" class="num-input" type="number" min="0" step="1" inputmode="numeric" value="${s2.dailyNew}">
        <label class="check"><input type="checkbox" id="plan-new-unlimited" ${s2.dailyNewUnlimited ? "checked" : ""}><span>不限</span></label>
      </div>
    </div>
    <div class="plan-row">
      <label>每日复习数</label>
      <div class="plan-input">
        <input id="plan-review" class="num-input" type="number" min="0" step="1" inputmode="numeric" value="${s2.dailyReview}">
        <label class="check"><input type="checkbox" id="plan-review-unlimited" ${s2.dailyReviewUnlimited ? "checked" : ""}><span>不限</span></label>
      </div>
    </div>
    <div class="plan-row">
      <label>每组单词数</label>
      <div class="plan-input">
        <input id="plan-group" class="num-input" type="number" min="1" max="100" step="1" inputmode="numeric" value="${s2.groupSize}">
      </div>
    </div>
    <p class="tiny">修改后当天队列立即按新数字重排，已学进度不丢；支持 0 与“不限”。每组学完会先展示本组单词小结。</p>`;
  }
  function renderModal(state2, ui2) {
    const m = ui2.modal;
    if (!m) return "";
    const s2 = state2.settings;
    let inner = "";
    let cls = "";
    if (m.type === "onboarding") {
      cls = "onboarding";
      inner = `
      <div class="onboard-emoji">📖</div>
      <h2>欢迎使用背单词</h2>
      <p class="modal-desc">先定下每天的小目标吧，之后随时可以在「今日计划」里修改。</p>
      <div class="plan-row"><label for="ob-new">每日新词数</label>
        <div class="plan-input"><input id="ob-new" class="num-input" type="number" min="0" step="1" value="${s2.dailyNew}"><label class="check"><input type="checkbox" id="ob-new-unlimited"><span>不限</span></label></div></div>
      <div class="plan-row"><label for="ob-review">每日复习数</label>
        <div class="plan-input"><input id="ob-review" class="num-input" type="number" min="0" step="1" value="${s2.dailyReview}"><label class="check"><input type="checkbox" id="ob-review-unlimited"><span>不限</span></label></div></div>
      <div class="plan-row"><label for="ob-group">每组单词数</label>
        <div class="plan-input"><input id="ob-group" class="num-input" type="number" min="1" max="100" step="1" value="${s2.groupSize}"></div></div>
      <p class="tiny">默认新词 20 / 复习 80 / 每组 10 个。0 表示今天不做该类；勾选“不限”则不限制数量。</p>
      <button class="btn-primary full" data-action="onboarding-confirm">开始学习</button>`;
    } else if (m.type === "plan") {
      inner = `
      <div class="modal-head"><h3>✨ 今日计划</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      ${planFields(s2)}
      <div class="advance-row">
        <button class="btn-soft full" data-action="advance-reviews">提前复习已学词</button>
        <p class="tiny">把已学单词（含今天刚学的）提前排进今天的复习队列，今日计数与学习进度保留。</p>
      </div>
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="plan-save">保存并重排</button>
      </div>`;
    } else if (m.type === "restart") {
      const decks = Array.isArray(state2.decks) ? state2.decks : [];
      const activeId = state2.settings.activeDeckId || decks[0] && decks[0].id;
      const deckOptions = decks.map(
        (d) => `<option value="${escapeHtml(d.id)}" ${d.id === activeId ? "selected" : ""}>${escapeHtml(d.name)}</option>`
      ).join("");
      inner = `
      <div class="modal-head"><h3>重新开始学习</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <p class="modal-desc">当前学习进行到哪里都可以重新开始，请选择范围：</p>
      <div class="restart-options">
        <button class="restart-option" data-action="restart-today">
          <span class="restart-option-title">重新开始今天的学习</span>
          <span class="restart-option-desc">清空今日计数，撤回今天作答对单词进度和统计的影响，从今天第一个单词重新开始。词库和之前的进度保留。</span>
        </button>
        <div class="restart-option restart-deck-option">
          <span class="restart-option-title">清空单个词库的学习进度</span>
          <span class="restart-option-desc">只把所选词库的单词变回新词并扣除对应作答统计，其他词库不受影响；词库、单词和收藏保留。</span>
          <div class="restart-deck-row">
            <select id="restart-deck" class="text-input restart-deck-select" aria-label="选择要清空进度的词库" ${decks.length ? "" : "disabled"}>${deckOptions}</select>
            <button class="btn-soft restart-deck-btn" data-action="restart-deck" type="button" ${decks.length ? "" : "disabled"}>清空该词库进度</button>
          </div>
        </div>
        <button class="restart-option danger" data-action="restart-all">
          <span class="restart-option-title">清空全部学习进度，从头开始</span>
          <span class="restart-option-desc">所有词库的单词都变回新词，累计作答和连续学习天数清零。词库、单词、收藏和设置保留。</span>
        </button>
      </div>
      <div class="modal-actions">
        <button class="btn-soft full" data-action="close-modal">取消</button>
      </div>`;
    } else if (m.type === "search") {
      inner = `
      <div class="modal-head"><h3>搜索单词</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <input id="search-input" class="text-input" type="search" placeholder="搜索当前词库的单词或释义" value="${escapeHtml(ui2.searchQuery || "")}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div id="search-results" class="search-results">${renderSearchResults(state2, ui2)}</div>`;
    } else if (m.type === "deck-name") {
      inner = `
      <div class="modal-head"><h3>${m.mode === "rename" ? "重命名词库" : "新建词库"}</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <label class="field-label">词库名称</label>
      <input id="deck-name-input" class="text-input" type="text" maxlength="40" value="${escapeHtml(m.value || "")}" placeholder="例如：考研核心词">
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="deck-name-save">确定</button>
      </div>`;
    } else if (m.type === "word-edit") {
      const w = state2.words.find((x) => x.id === m.wordId);
      if (!w) return "";
      cls = "word-modal";
      inner = `
      <div class="modal-head"><h3>编辑单词</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <label class="field-label">单词 <span class="req">*</span></label>
      <input id="we-word" class="text-input" type="text" value="${escapeHtml(w.word)}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <label class="field-label">音标</label>
      <input id="we-phonetic" class="text-input" type="text" value="${escapeHtml(w.phonetic || "")}">
      <label class="field-label">释义</label>
      <textarea id="we-meaning" class="textarea" rows="3">${escapeHtml(w.meaning || "")}</textarea>
      <label class="field-label">例句</label>
      <textarea id="we-example" class="textarea" rows="2">${escapeHtml(w.example || "")}</textarea>
      <label class="check starred-check"><input type="checkbox" id="we-starred" ${w.starred ? "checked" : ""}><span>星标收藏</span></label>
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="word-save">保存</button>
      </div>`;
    } else {
      return "";
    }
    return `<div class="modal-backdrop" data-action="close-modal-backdrop"><div class="modal ${cls}" role="dialog" aria-modal="true">${inner}</div></div>`;
  }

  // src/main.js
  var state = null;
  var systemThemeMedia = null;
  var appliedTheme = null;
  var lastViewHtml = "";
  var lastTabbarHtml = "";
  var lastModalHtml = null;
  var wordListFrame = 0;
  var searchFrame = 0;
  function appNow() {
    const shift = state && state.settings && Number.isFinite(state.settings.shiftDays) ? state.settings.shiftDays : 0;
    return Date.now() + shift * DAY_MS;
  }
  var ui = {
    screen: "learn",
    deckQuery: "",
    deckStatus: "all",
    starOnly: false,
    addTab: "manual",
    manualDeckId: null,
    manualDraft: { word: "", phonetic: "", meaning: "", example: "" },
    manualLookup: { status: "", word: "", source: "" },
    pasteText: "",
    importPreview: null,
    importDeckName: "",
    importFileName: "",
    modal: null,
    searchQuery: "",
    reminderStatus: "",
    lastReminderSyncAt: 0,
    currentQid: null,
    flipped: false,
    reveal: null,
    lookupTimer: null,
    lookupSeq: 0,
    lastScreen: "learn",
    hold: null,
    summaryMasked: false,
    deckLimit: 60,
    history: [],
    peek: null
  };
  var snapshots;
  var saveTicket = 0;
  var beforeAnswer = null;
  var restoring = false;
  async function saveState(current, catalogChanged = true) {
    if (restoring) return false;
    const ticket = ++saveTicket;
    const warning = document.getElementById("save-warning");
    try {
      await snapshots.save(current, catalogChanged);
      if (ticket === saveTicket) warning.hidden = true;
      return true;
    } catch (error) {
      console.error("保存失败", error);
      if (ticket === saveTicket) warning.hidden = false;
      return false;
    }
  }
  async function boot() {
    let loaded;
    try {
      snapshots = await openSnapshots();
      loaded = await snapshots.load();
    } catch (error) {
      showRecovery({ error });
      return;
    }
    if (loaded.error) return showRecovery(loaded, snapshots);
    state = loaded.state;
    if (!state) {
      state = createDefaultState();
      seedSampleDeck(state, sample_deck_default);
    } else {
      syncSampleDeck(state, sample_deck_default);
    }
    const now = appNow();
    ensureToday(state, now);
    rebuildQueue(state, now);
    saveState(state);
    systemThemeMedia = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    if (systemThemeMedia) {
      const onSystemTheme = () => {
        if (state.settings.theme === "system") applyTheme();
      };
      if (typeof systemThemeMedia.addEventListener === "function") systemThemeMedia.addEventListener("change", onSystemTheme);
      else if (typeof systemThemeMedia.addListener === "function") systemThemeMedia.addListener(onSystemTheme);
    }
    applyTheme();
    if (!state.settings.onboarded) ui.modal = { type: "onboarding" };
    render();
    setInterval(tick, 1e3);
    document.addEventListener("visibilitychange", onVisibility);
    void initReminders({ silent: true });
  }
  function applyTheme() {
    if (!state) return;
    const sysDark = !!(systemThemeMedia && systemThemeMedia.matches);
    const theme = resolveTheme(state.settings.theme, sysDark);
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0c140f" : "#e9f5ec");
    if (theme !== appliedTheme) {
      appliedTheme = theme;
      syncStatusBar(theme === "dark");
    }
  }
  function syncCurrentItem(now) {
    if (ui.screen !== "learn") return null;
    const item = pickNextItem(state.today, now, ui.currentQid);
    if (item && item.qid !== ui.currentQid) {
      ui.currentQid = item.qid;
      if (!ui.hold) {
        ui.flipped = false;
        ui.reveal = null;
      }
    }
    return item;
  }
  function render(force = false) {
    if (force) lastViewHtml = "";
    applyTheme();
    const now = appNow();
    if (ui.screen !== "learn") ui.reveal = null;
    const prevDate = state.today ? state.today.date : null;
    ensureToday(state, now);
    if (prevDate && prevDate !== state.today.date) {
      rebuildQueue(state, now);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
    }
    if (!Array.isArray(ui.history)) ui.history = [];
    const activeDeckId = state.settings.activeDeckId;
    ui.history = ui.history.filter((id) => {
      const w = state.words.find((x) => x.id === id);
      return !!w && w.deckId === activeDeckId;
    });
    if (ui.peek) {
      const idx = Number(ui.peek.index);
      if (!Number.isInteger(idx) || idx < 0 || idx >= ui.history.length) ui.peek = null;
    }
    if (ui.screen === "learn") syncCurrentItem(now);
    if (ui.screen === "learn" && ui.hold && !state.words.some((w) => w.id === ui.hold.wordId)) {
      ui.hold = null;
    }
    const view = document.getElementById("view");
    const item = ui.screen === "learn" ? pickNextItem(state.today, now, ui.currentQid) : null;
    if (ui.screen === "learn") {
      if (ui.hold) ensureWordDetails(ui.hold.wordId);
      else if (state.today.summaryGroup == null && item) ensureWordDetails(item.wordId);
    }
    let html = "";
    if (ui.screen === "learn") html = renderLearn(state, ui, { now, item, flipped: ui.flipped });
    else if (ui.screen === "decks") html = renderDecks(state, ui);
    else if (ui.screen === "add") html = renderAdd(state, ui);
    else if (ui.screen === "stats") html = renderStats(state, ui, { now });
    else if (ui.screen === "settings") html = renderSettings(state, ui);
    if (html !== lastViewHtml) {
      view.innerHTML = html;
      lastViewHtml = html;
    }
    if (ui.lastScreen !== ui.screen) {
      view.scrollTop = 0;
      window.scrollTo(0, 0);
      ui.lastScreen = ui.screen;
    }
    const tabbar = document.getElementById("tabbar");
    const tabHtml = renderTabbar(ui);
    if (tabHtml !== lastTabbarHtml) {
      tabbar.innerHTML = tabHtml;
      lastTabbarHtml = tabHtml;
    }
    tabbar.style.display = ui.screen === "add" ? "none" : "";
    renderModal2();
  }
  function renderModal2() {
    const root = document.getElementById("modal-root");
    const html = renderModal(state, ui);
    if (html !== lastModalHtml) {
      root.innerHTML = html;
      lastModalHtml = html;
    }
    if (ui.modal) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }
  }
  function focusLater(id, select = false) {
    setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.focus();
      if (select && el.select) el.select();
    }, 60);
  }
  function tick() {
    if (!state || restoring) return;
    const now = appNow();
    if (!state.today || state.today.date !== dayStr(now)) {
      const prev = state.today ? state.today.date : null;
      ensureToday(state, now);
      rebuildQueue(state, now);
      saveState(state);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      render();
      return;
    }
    if (ui.screen === "learn" && document.visibilityState === "visible" && state.today.summaryGroup == null && !ui.hold && !ui.modal) {
      const item = pickNextItem(state.today, now, ui.currentQid);
      if (item) {
        if (ui.currentQid !== item.qid) {
          ui.currentQid = item.qid;
          ui.flipped = false;
          render();
          return;
        }
        addSeconds(state, now, 1);
        const timeEl = document.getElementById("stat-time");
        if (timeEl) timeEl.textContent = `${Math.floor((state.today.seconds || 0) / 60)} min`;
        if (state.today.seconds % 15 === 0) saveState(state, false);
      } else {
        const waitEl = document.getElementById("wait-countdown");
        if (waitEl) {
          const nextAt = nextRetryAt(state.today);
          if (nextAt != null) {
            if (nextAt <= now) {
              ui.currentQid = null;
              render();
            } else {
              waitEl.textContent = fmtCountdown(nextAt - now);
            }
          }
        }
      }
    }
  }
  function onVisibility() {
    if (!state) return;
    if (document.visibilityState !== "visible") {
      saveState(state, false);
      return;
    }
    const now = appNow();
    const prev = state.today ? state.today.date : null;
    ensureToday(state, now);
    if (prev !== state.today.date) {
      rebuildQueue(state, now);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
      saveState(state);
      if (ui.screen === "learn") render();
    }
    if (state.settings.reminderOn && isNative() && Date.now() - (ui.lastReminderSyncAt || 0) > 6 * 3600 * 1e3) {
      void initReminders({ silent: true });
    }
  }
  function defaultImportDeckName() {
    const d = /* @__PURE__ */ new Date();
    return `导入词库 ${d.getMonth() + 1}-${d.getDate()}`;
  }
  function updateWordListDom() {
    const el = document.getElementById("word-list");
    if (el) el.innerHTML = renderWordList(state, ui);
  }
  function scheduleWordListUpdate() {
    if (wordListFrame) return;
    wordListFrame = requestAnimationFrame(() => {
      wordListFrame = 0;
      updateWordListDom();
    });
  }
  function scheduleSearchResultsUpdate() {
    if (searchFrame) return;
    searchFrame = requestAnimationFrame(() => {
      searchFrame = 0;
      const resEl = document.getElementById("search-results");
      if (resEl) resEl.innerHTML = renderSearchResults(state, ui);
    });
  }
  function updateLookupStatusDom() {
    const el = document.getElementById("lookup-status");
    if (!el) return;
    const s2 = ui.manualLookup.status || "";
    el.textContent = s2;
    el.classList.toggle("show", !!s2);
  }
  function updateReminderStatusDom() {
    const el = document.getElementById("reminder-status");
    if (el) el.textContent = ui.reminderStatus || "";
  }
  function focusWordInput() {
    setTimeout(() => {
      const el = document.getElementById("manual-word");
      if (el) el.focus();
    }, 40);
  }
  function finishAnswer(action, qid) {
    const now = appNow();
    const res = answerCard(state, Number(qid), action, now);
    if (!res.ok) {
      showToast(res.error || "操作失败");
      return;
    }
    beforeAnswer = { history: ui.history.slice(), qid: res.item.qid };
    if (!res.item.verify) maybeMarkGroupSummary(res.item.group);
    saveState(state, false);
    if (action === "easy" && res.word) showToast(`「${res.word.word}」已标记为太简单，之后会降低复习频率`);
    pushHistory(res.item && res.item.wordId);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    render();
  }
  function maybeMarkGroupSummary(group) {
    if (!state || !state.today || !Number.isFinite(group)) return;
    if (groupComplete(state.today, group)) state.today.summaryGroup = group;
  }
  function handleAnswer(action, qid) {
    const q = Number(qid);
    if (action === "unknown") {
      const now = appNow();
      const res = answerCard(state, q, "unknown", now);
      if (!res.ok) {
        showToast(res.error || "操作失败");
        return;
      }
      beforeAnswer = { history: ui.history.slice(), qid: res.item.qid };
      saveState(state, false);
      ui.hold = { wordId: res.item.wordId, group: res.item.group };
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      render();
      return;
    }
    if (!ui.reveal || ui.reveal.qid !== q) {
      ui.reveal = { qid: q, choice: action };
      ui.flipped = true;
      render();
      return;
    }
    finishAnswer(action, q);
  }
  function handleNextCard() {
    const hold = ui.hold;
    ui.hold = null;
    ui.flipped = false;
    ui.reveal = null;
    if (hold) {
      pushHistory(hold.wordId);
      maybeMarkGroupSummary(hold.group);
    }
    saveState(state, false);
    ui.currentQid = null;
    render();
  }
  function pushHistory(wordId) {
    if (!wordId) return;
    if (!Array.isArray(ui.history)) ui.history = [];
    if (ui.history[ui.history.length - 1] === wordId) return;
    ui.history.push(wordId);
    if (ui.history.length > 100) ui.history.splice(0, ui.history.length - 100);
  }
  function clearLearnHistory() {
    ui.history = [];
    ui.peek = null;
  }
  function showPreviousWord() {
    if (!Array.isArray(ui.history) || !ui.history.length) {
      showToast("还没有上一个单词");
      return;
    }
    if (ui.peek) {
      if (ui.peek.index > 0) {
        ui.peek = { index: ui.peek.index - 1 };
        render();
      } else {
        showToast("已经是最早的单词了");
      }
      return;
    }
    ui.peek = { index: ui.history.length - 1 };
    render();
  }
  function movePeekForward() {
    if (!ui.peek) return;
    if (ui.peek.index < ui.history.length - 1) {
      ui.peek = { index: ui.peek.index + 1 };
    } else {
      ui.peek = null;
    }
    render();
  }
  function backToLearning() {
    if (!ui.peek) return;
    ui.peek = null;
    render();
  }
  function handleLearnSwipe(intent) {
    if (intent === "right") {
      showPreviousWord();
    } else if (intent === "left") {
      if (ui.peek) movePeekForward();
      else showToast("已经是当前单词了");
    }
  }
  var formsTried = /* @__PURE__ */ new Set();
  var synTried = /* @__PURE__ */ new Set();
  var exampleTried = /* @__PURE__ */ new Set();
  function ensureWordDetails(wordId) {
    if (!state) return;
    const word = state.words.find((w) => w.id === wordId);
    if (!word) return;
    const key = String(word.word || "").trim().toLowerCase();
    if (!key) return;
    if (!word.forms && !formsTried.has(key)) {
      formsTried.add(key);
      lookupOffline(word.word).then((hit) => {
        if (!hit || !hit.forms) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.forms) return;
        target.forms = hit.forms;
        saveState(state);
        if (ui.screen === "learn") render();
      }).catch(() => {
      });
    }
    if (!word.synonyms && !synTried.has(key)) {
      synTried.add(key);
      lookupSynonyms(word.word, word.meaning).then((syns) => {
        if (!syns) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.synonyms) return;
        target.synonyms = syns;
        saveState(state);
        if (ui.screen === "learn") render();
      }).catch(() => {
      });
    }
    if (!word.example && !exampleTried.has(key)) {
      exampleTried.add(key);
      lookupExample(word.word, word.meaning).then((ex) => {
        if (!ex) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.example) return;
        target.example = ex;
        saveState(state);
        if (ui.screen === "learn") render();
      }).catch(() => {
      });
    }
  }
  function handleEasy(qid) {
    finishAnswer("easy", qid);
  }
  function readLimitInputs(newId, newUnlimId, reviewId, reviewUnlimId) {
    const newUnlim = !!document.getElementById(newUnlimId)?.checked;
    const reviewUnlim = !!document.getElementById(reviewUnlimId)?.checked;
    const rawNew = String(document.getElementById(newId)?.value ?? "").trim();
    const rawReview = String(document.getElementById(reviewId)?.value ?? "").trim();
    const parse = (raw) => {
      if (raw === "") return 0;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) return NaN;
      return n;
    };
    const dailyNew = parse(rawNew);
    const dailyReview = parse(rawReview);
    if (Number.isNaN(dailyNew) || Number.isNaN(dailyReview)) {
      showToast("请输入 0 或正整数");
      return null;
    }
    return { dailyNew, dailyNewUnlimited: newUnlim, dailyReview, dailyReviewUnlimited: reviewUnlim };
  }
  function applyPlan(values, { closeModal = true, message = "已按新计划重排今日队列" } = {}) {
    Object.assign(state.settings, values);
    rebuildQueue(state, appNow());
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    if (closeModal) {
      ui.modal = null;
      renderModal2();
    }
    render();
    showToast(message);
  }
  function handleOnboardingConfirm() {
    const vals = readLimitInputs("ob-new", "ob-new-unlimited", "ob-review", "ob-review-unlimited");
    if (!vals) return;
    const groupSize = readGroupSizeValue("ob-group");
    if (groupSize == null) {
      showToast("每组单词数请输入 1–100 的整数");
      return;
    }
    state.settings.dailyNew = vals.dailyNew;
    state.settings.dailyNewUnlimited = vals.dailyNewUnlimited;
    state.settings.dailyReview = vals.dailyReview;
    state.settings.dailyReviewUnlimited = vals.dailyReviewUnlimited;
    state.settings.groupSize = groupSize;
    state.settings.onboarded = true;
    rebuildQueue(state, appNow());
    saveState(state);
    ui.modal = null;
    clearLearnHistory();
    renderModal2();
    render();
    initReminders();
  }
  function handlePlanSave() {
    const vals = readLimitInputs("plan-new", "plan-new-unlimited", "plan-review", "plan-review-unlimited");
    if (!vals) return;
    const groupSize = readGroupSizeValue("plan-group");
    if (groupSize == null) {
      showToast("每组单词数请输入 1–100 的整数");
      return;
    }
    vals.groupSize = groupSize;
    applyPlan(vals);
  }
  function readGroupSizeValue(id) {
    const raw = String(document.getElementById(id)?.value ?? "").trim();
    const n = raw === "" ? NaN : Number(raw);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 100) return null;
    return n;
  }
  async function handleSettingChange(el) {
    const key = el.dataset.setting;
    const now = appNow();
    if (key === "dailyNew" || key === "dailyReview") {
      const raw = String(el.value ?? "").trim();
      const n = raw === "" ? 0 : Number(raw);
      if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) {
        showToast("请输入 0 或正整数");
        render(true);
        return;
      }
      state.settings[key] = n;
      rebuildQueue(state, now);
      saveState(state);
      render();
      showToast("已按新数量重排今日队列");
    } else if (key === "dailyNewUnlimited" || key === "dailyReviewUnlimited") {
      state.settings[key] = !!el.checked;
      rebuildQueue(state, now);
      saveState(state);
      render();
      showToast("今日队列已重排");
    } else if (key === "groupSize") {
      const raw = String(el.value ?? "").trim();
      const n = raw === "" ? NaN : Number(raw);
      if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 100) {
        showToast("每组单词数请输入 1–100 的整数");
        render(true);
        return;
      }
      state.settings.groupSize = n;
      rebuildQueue(state, now);
      saveState(state);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      render();
      showToast("已按新的每组数量重排今日队列");
    } else if (key === "reminderOn") {
      state.settings.reminderOn = !!el.checked;
      saveState(state);
      render();
      const res = await syncDailyReminder(state.settings, { promptExact: true });
      ui.lastReminderSyncAt = Date.now();
      ui.reminderStatus = res.message;
      updateReminderStatusDom();
      if (!res.ok) showToast(res.message, 3400);
      else if (res.exact === false) showToast(res.message, 4200);
    } else if (key === "reminderTime") {
      if (!/^\d{2}:\d{2}$/.test(el.value || "")) {
        render(true);
        return;
      }
      state.settings.reminderTime = el.value;
      saveState(state);
      const res = await syncDailyReminder(state.settings, { promptExact: true });
      ui.lastReminderSyncAt = Date.now();
      ui.reminderStatus = res.message;
      updateReminderStatusDom();
      if (!res.ok) showToast(res.message, 3400);
      else if (res.exact === false) showToast(res.message, 4200);
    }
  }
  async function initReminders(options = {}) {
    if (!state.settings.reminderOn) return;
    const res = await syncDailyReminder(state.settings, { promptExact: !!options.promptExact });
    ui.lastReminderSyncAt = Date.now();
    ui.reminderStatus = res.message;
    updateReminderStatusDom();
    if (!res.ok && isNative() && options.silent === false) showToast(res.message, 3200);
  }
  function switchDeck(deckId) {
    if (!state.decks.some((d) => d.id === deckId)) return;
    if (state.settings.activeDeckId === deckId) return;
    state.settings.activeDeckId = deckId;
    rebuildQueue(state, appNow());
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    ui.deckQuery = "";
    ui.deckStatus = "all";
    ui.starOnly = false;
    ui.deckLimit = 60;
    render();
  }
  function handleDeckDelete(deckId) {
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) return;
    const count = state.words.filter((w) => w.deckId === deckId).length;
    if (!window.confirm(`删除词库「${deck.name}」？
其中的 ${count} 个单词及学习进度也会被删除。`)) return;
    const wasActive = state.settings.activeDeckId === deckId;
    deleteDeck(state, deckId);
    const now = appNow();
    if (wasActive) {
      resetToday(state, now);
    } else {
      rebuildQueue(state, now);
    }
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    ui.deckLimit = 60;
    render();
    showToast("词库已删除");
  }
  function openDeckNameModal(mode, deckId) {
    const deck = deckId ? state.decks.find((d) => d.id === deckId) : null;
    ui.modal = { type: "deck-name", mode, deckId: deckId || null, value: deck ? deck.name : "" };
    renderModal2();
    focusLater("deck-name-input", mode === "rename");
  }
  function handleDeckNameSave() {
    const m = ui.modal;
    if (!m || m.type !== "deck-name") return;
    const name = String(document.getElementById("deck-name-input")?.value || "").trim();
    if (!name) {
      showToast("请输入词库名称");
      return;
    }
    if (m.mode === "new") {
      if (state.decks.some((d) => d.name === name)) {
        showToast("已存在同名词库，请换一个名字");
        return;
      }
      const deck = createDeck(state, name);
      if (!state.settings.activeDeckId) state.settings.activeDeckId = deck.id;
      rebuildQueue(state, appNow());
      saveState(state);
      ui.modal = null;
      renderModal2();
      render();
      showToast(`已新建词库「${name}」`);
    } else {
      if (state.decks.some((d) => d.id !== m.deckId && d.name === name)) {
        showToast("已存在同名词库，请换一个名字");
        return;
      }
      renameDeck(state, m.deckId, name);
      saveState(state);
      ui.modal = null;
      renderModal2();
      render();
      showToast("已重命名词库");
    }
  }
  function handleWordSave() {
    const m = ui.modal;
    if (!m || m.type !== "word-edit") return;
    const word = state.words.find((w) => w.id === m.wordId);
    if (!word) return;
    const value = String(document.getElementById("we-word")?.value || "").trim();
    if (!value) {
      showToast("单词不能为空");
      return;
    }
    const dup = findWordByText(state, word.deckId, value);
    if (dup && dup.id !== word.id) {
      showToast(`词库中已存在「${value}」，请勿重复`);
      return;
    }
    updateWord(state, word.id, {
      word: value,
      phonetic: document.getElementById("we-phonetic")?.value || "",
      meaning: document.getElementById("we-meaning")?.value || "",
      example: document.getElementById("we-example")?.value || "",
      starred: !!document.getElementById("we-starred")?.checked
    });
    saveState(state);
    ui.modal = null;
    renderModal2();
    render();
    showToast("已保存");
  }
  function handleWordDelete(wordId) {
    const w = state.words.find((x) => x.id === wordId);
    if (!w) return;
    if (!window.confirm(`删除单词「${w.word}」及其学习进度？`)) return;
    deleteWord(state, wordId);
    rebuildQueue(state, appNow());
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    render();
    showToast("已删除单词");
  }
  function handleToggleStar(wordId) {
    const w = state.words.find((x) => x.id === wordId);
    if (!w) return;
    w.starred = !w.starred;
    saveState(state);
    updateWordListDom();
  }
  function updateManualDraftFromDom() {
    const get = (id) => document.getElementById(id);
    if (get("manual-word")) ui.manualDraft.word = get("manual-word").value;
    if (get("manual-phonetic")) ui.manualDraft.phonetic = get("manual-phonetic").value;
    if (get("manual-meaning")) ui.manualDraft.meaning = get("manual-meaning").value;
    if (get("manual-example")) ui.manualDraft.example = get("manual-example").value;
  }
  function scheduleLookup() {
    clearTimeout(ui.lookupTimer);
    const word = ui.manualDraft.word.trim();
    if (word.length < 2) return;
    ui.lookupTimer = setTimeout(() => runLookup(), 550);
  }
  async function runLookup() {
    updateManualDraftFromDom();
    const word = ui.manualDraft.word.trim();
    if (!word) return;
    const seq = ++ui.lookupSeq;
    ui.manualLookup = { status: "🔍 正在查词…", word, source: "" };
    updateLookupStatusDom();
    const res = await lookupWord(word);
    if (seq !== ui.lookupSeq) return;
    if (ui.manualDraft.word.trim() !== word) return;
    if (res) {
      const filled = [];
      if (!ui.manualDraft.phonetic && res.phonetic) {
        ui.manualDraft.phonetic = res.phonetic;
        const el = document.getElementById("manual-phonetic");
        if (el) el.value = res.phonetic;
        filled.push("音标");
      }
      if (!ui.manualDraft.meaning && res.meaning) {
        ui.manualDraft.meaning = res.meaning;
        const el = document.getElementById("manual-meaning");
        if (el) el.value = res.meaning;
        filled.push("释义");
      }
      const srcLabel = res.source === "offline" ? "离线词表" : "在线词典（英英）";
      ui.manualLookup = {
        status: filled.length ? `已从${srcLabel}补全${filled.join("、")}` : `已查词（${srcLabel}），已有内容未覆盖`,
        word,
        source: res.source
      };
    } else {
      ui.manualLookup = { status: "未找到释义，请手动填写", word, source: "" };
    }
    updateLookupStatusDom();
  }
  function handleManualSave() {
    updateManualDraftFromDom();
    const now = appNow();
    const deckId = document.getElementById("manual-deck")?.value || ui.manualDeckId || state.settings.activeDeckId;
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) {
      showToast("请先新建一个词库");
      return;
    }
    const word = ui.manualDraft.word.trim();
    if (!word) {
      showToast("请输入单词");
      focusWordInput();
      return;
    }
    if (findWordByText(state, deckId, word)) {
      showToast(`「${word}」已存在于该词库，已跳过`);
      return;
    }
    const res = addWord(state, deckId, ui.manualDraft);
    if (!res.ok) {
      showToast(res.error || "添加失败");
      return;
    }
    rebuildQueue(state, now);
    saveState(state);
    clearTimeout(ui.lookupTimer);
    ui.lookupSeq += 1;
    ui.manualDraft = { word: "", phonetic: "", meaning: "", example: "" };
    ui.manualLookup = { status: "", word: "", source: "" };
    ui.manualDeckId = deckId;
    showToast(`已添加「${word}」到「${deck.name}」`);
    render();
    focusWordInput();
  }
  function handlePasteParse() {
    const text = ui.pasteText || "";
    if (!text.trim()) {
      showToast("请先粘贴词表内容");
      return;
    }
    try {
      const res = parseImportText(text);
      if (res.type === "backup") {
        ui.importPreview = { source: "paste", backup: true, data: res.data };
      } else {
        ui.importPreview = {
          source: "paste",
          format: res.format,
          sharedDeck: !!res.sharedDeck,
          parsed: res.parsed,
          words: res.words,
          duplicates: res.duplicates,
          emptySkipped: res.emptySkipped,
          totalRows: res.totalRows,
          backup: false
        };
        if (!ui.importDeckName) ui.importDeckName = res.deckName || defaultImportDeckName();
      }
      render();
    } catch (e) {
      showToast("解析失败：" + e.message, 3500);
    }
  }
  async function handleImportFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const isJson = /\.json$/i.test(file.name);
      let res;
      if (isJson) res = parseJSONImport(text);
      else res = parseImportText(text);
      if (res.type === "backup") {
        ui.importPreview = { source: "file", backup: true, data: res.data };
        ui.importDeckName = "";
        ui.importFileName = file.name;
      } else {
        const baseName = file.name.replace(/\.[^.]+$/, "");
        const totalRows = res.totalRows != null ? res.totalRows : res.words.length + (res.duplicates || 0) + (res.emptySkipped || 0);
        ui.importPreview = {
          source: "file",
          format: res.format || "json",
          sharedDeck: !!res.sharedDeck,
          parsed: res.parsed,
          words: res.words,
          duplicates: res.duplicates,
          emptySkipped: res.emptySkipped,
          totalRows,
          backup: false
        };
        ui.importDeckName = res.name || res.deckName || baseName || defaultImportDeckName();
        ui.importFileName = file.name;
      }
      render();
    } catch (e) {
      showToast("解析失败：" + e.message, 3500);
    }
  }
  async function applyBackupData(data) {
    let ns;
    try {
      ns = restoreFromBackup(data);
    } catch (e) {
      showToast(e.message);
      return;
    }
    if (!window.confirm("恢复备份会覆盖当前全部词库、学习进度和设置，确定继续吗？")) return;
    const now = Date.now() + ns.settings.shiftDays * DAY_MS;
    ensureToday(ns, now);
    rebuildQueue(ns, now);
    restoring = true;
    try {
      await snapshots.save(ns);
    } catch {
      showToast("恢复失败，原数据已保留，请检查存储空间");
      return;
    } finally {
      restoring = false;
    }
    state = ns;
    document.getElementById("save-warning").hidden = true;
    ui.modal = null;
    ui.screen = "learn";
    ui.currentQid = null;
    ui.flipped = false;
    clearLearnHistory();
    ui.importPreview = null;
    ui.importDeckName = "";
    ui.importFileName = "";
    ui.pasteText = "";
    ui.deckQuery = "";
    ui.deckStatus = "all";
    ui.starOnly = false;
    ui.hold = null;
    ui.reveal = null;
    ui.deckLimit = 60;
    ui.manualDraft = { word: "", phonetic: "", meaning: "", example: "" };
    ui.manualLookup = { status: "", word: "", source: "" };
    render();
    showToast("已恢复备份，词库与学习进度已覆盖");
  }
  async function handleRestoreFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        showToast("备份文件不是有效的 JSON", 3e3);
        return;
      }
      applyBackupData(data);
    } catch (e) {
      showToast("读取备份失败：" + e.message, 3e3);
    }
  }
  function handleImportConfirm() {
    const p = ui.importPreview;
    if (!p) return;
    if (p.backup) {
      applyBackupData(p.data);
      return;
    }
    if (!p.words || !p.words.length) {
      showToast("没有可导入的单词");
      return;
    }
    const input = document.getElementById("import-deck-name");
    const name = String((input ? input.value : ui.importDeckName) || "").trim() || defaultImportDeckName();
    const now = appNow();
    const { deck, added, skipped } = importDeck(state, name, p.words);
    ensureToday(state, now);
    rebuildQueue(state, now);
    saveState(state);
    ui.importPreview = null;
    ui.importDeckName = "";
    ui.importFileName = "";
    ui.pasteText = "";
    ui.manualDeckId = deck.id;
    ui.deckQuery = "";
    ui.deckStatus = "all";
    ui.starOnly = false;
    ui.deckLimit = 60;
    ui.screen = "learn";
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    showToast(`已创建「${deck.name}」，导入 ${added} 个单词${skipped ? `（重复 ${skipped} 条已跳过）` : ""}`);
    render();
  }
  function handleMappingChange(el) {
    const p = ui.importPreview;
    if (!p || !p.parsed) return;
    const field = el.dataset.field;
    if (!FIELD_LABELS[field]) return;
    const val = Number(el.value);
    if (field === "word" && val === -1) return;
    p.parsed.mapping[field] = val;
    const built = buildWordsFromTable(p.parsed);
    p.words = built.words;
    p.duplicates = built.duplicates;
    p.emptySkipped = built.emptySkipped;
    const previewEl = document.getElementById("import-preview");
    if (previewEl) previewEl.innerHTML = renderImportPreview(state, ui);
  }
  async function handleExportBackup() {
    const text = exportBackupText(state);
    const fileName = `wordapp-backup-${dayStr(appNow())}.json`;
    const res = await exportBackupFile(text, fileName);
    if (res.ok) showToast("备份已导出");
    else showToast(res.message || "导出失败", 3e3);
  }
  async function handleExportDeck(deckId) {
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) {
      showToast("词库不存在");
      return;
    }
    const count = state.words.filter((w) => w.deckId === deck.id).length;
    if (!count) {
      showToast("词库是空的，没有可导出的单词");
      return;
    }
    let text;
    try {
      text = exportDeckText(state, deck.id, appNow());
    } catch (e) {
      showToast(e.message || "导出失败", 3e3);
      return;
    }
    const safe = String(deck.name || "词库").replace(/[\\/:*?"<>|\s]+/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "deck";
    const fileName = `wordapp-deck-${safe}.json`;
    const res = await exportBackupFile(text, fileName, {
      title: `词库：${deck.name}`,
      text: `背单词词库「${deck.name}」（${count} 词）`,
      dialogTitle: "分享 / 导出词库"
    });
    if (res.ok) showToast("词库已导出，可发给朋友导入");
    else showToast(res.message || "导出失败", 3e3);
  }
  function handleAction(actionEl, e) {
    const action = actionEl.dataset.action;
    const now = appNow();
    switch (action) {
      case "nav": {
        const screen = actionEl.dataset.screen;
        if (!["learn", "decks", "stats", "settings", "add"].includes(screen)) return;
        ui.screen = screen;
        ui.modal = null;
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        ui.peek = null;
        if (screen === "decks") ui.deckLimit = 60;
        if (screen === "learn") {
          const prevDate = state.today ? state.today.date : null;
          ensureToday(state, now);
          if (prevDate !== state.today.date) rebuildQueue(state, now);
        }
        render();
        break;
      }
      case "open-plan":
        ui.modal = { type: "plan" };
        renderModal2();
        break;
      case "open-restart":
        ui.modal = { type: "restart" };
        renderModal2();
        break;
      case "open-search":
        ui.modal = { type: "search" };
        ui.searchQuery = "";
        renderModal2();
        focusLater("search-input");
        break;
      case "close-modal":
        ui.modal = null;
        renderModal2();
        break;
      case "close-modal-backdrop":
        if (e.target === actionEl) {
          ui.modal = null;
          renderModal2();
        }
        break;
      case "open-add":
        ui.screen = "add";
        ui.modal = null;
        ui.currentQid = null;
        render();
        break;
      case "open-import":
        ui.screen = "add";
        ui.addTab = "file";
        ui.modal = null;
        ui.currentQid = null;
        ui.importPreview = null;
        ui.importDeckName = "";
        ui.importFileName = "";
        render();
        break;
      case "deck-export":
        handleExportDeck(actionEl.dataset.deckId || state.settings.activeDeckId);
        break;
      case "retry-save":
        saveState(state).then((ok) => {
          if (ok) showToast("已保存");
        });
        break;
      case "emergency-export":
        handleExportBackup();
        break;
      case "undo-answer":
        if (!undoAnswer(state, now)) {
          showToast("已无法撤销这次作答");
          render();
          break;
        }
        ui.history = beforeAnswer.history;
        ui.currentQid = beforeAnswer.qid;
        ui.peek = ui.hold = ui.reveal = null;
        ui.flipped = false;
        saveState(state, false);
        render();
        showToast("已撤销上次作答");
        break;
      case "answer":
        handleAnswer(actionEl.dataset.value, actionEl.dataset.qid);
        break;
      case "next-card":
        handleNextCard();
        break;
      case "back-to-learning":
        backToLearning();
        break;
      case "next-group":
        state.today.summaryGroup = null;
        saveState(state, false);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        render();
        break;
      case "toggle-summary-mask":
        ui.summaryMasked = !ui.summaryMasked;
        render();
        break;
      case "set-theme": {
        const v = actionEl.dataset.themeValue;
        if (v !== "light" && v !== "dark" && v !== "system") break;
        state.settings.theme = v;
        saveState(state);
        applyTheme();
        render();
        showToast(v === "dark" ? "已切换为深色主题" : v === "light" ? "已切换为浅色主题" : "主题已跟随系统");
        break;
      }
      case "load-more-words":
        ui.deckLimit = (Number(ui.deckLimit) || 60) + 100;
        updateWordListDom();
        break;
      case "easy":
        handleEasy(actionEl.dataset.qid);
        break;
      case "speak": {
        const text = actionEl.dataset.text || "";
        speak(text).then((ok) => {
          if (!ok) showToast("当前设备不支持发音");
        });
        break;
      }
      case "next-day": {
        state.settings.shiftDays = Math.min(3650, (state.settings.shiftDays || 0) + 1);
        const nextNow = appNow();
        ensureToday(state, nextNow);
        rebuildQueue(state, nextNow);
        saveState(state);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.modal = null;
        ui.screen = "learn";
        render();
        showToast("已进入下一天，今日任务已重新排好");
        break;
      }
      case "drop-retries":
        dropPendingRetries(state, now);
        saveState(state);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        render();
        showToast("好的，今天先到这里");
        break;
      case "select-deck":
        switchDeck(actionEl.dataset.deckId);
        break;
      case "deck-new":
        openDeckNameModal("new", null);
        break;
      case "deck-rename":
        openDeckNameModal("rename", actionEl.dataset.deckId);
        break;
      case "deck-delete":
        handleDeckDelete(actionEl.dataset.deckId);
        break;
      case "deck-name-save":
        handleDeckNameSave();
        break;
      case "deck-status":
        ui.deckStatus = actionEl.dataset.value || "all";
        ui.deckLimit = 60;
        render();
        break;
      case "filter-star":
        ui.starOnly = !ui.starOnly;
        ui.deckLimit = 60;
        render();
        break;
      case "focus-deck-search":
        focusLater("deck-search");
        break;
      case "toggle-star":
        handleToggleStar(actionEl.dataset.wordId);
        break;
      case "word-edit":
        ui.modal = { type: "word-edit", wordId: actionEl.dataset.wordId };
        renderModal2();
        break;
      case "word-save":
        handleWordSave();
        break;
      case "word-delete":
        handleWordDelete(actionEl.dataset.wordId);
        break;
      case "search-result":
        ui.modal = { type: "word-edit", wordId: actionEl.dataset.wordId };
        renderModal2();
        break;
      case "manual-deck":
        ui.manualDeckId = actionEl.value;
        break;
      case "manual-lookup":
        runLookup();
        break;
      case "manual-save":
        handleManualSave();
        break;
      case "add-tab":
        ui.addTab = actionEl.dataset.value || "manual";
        ui.importPreview = null;
        ui.importFileName = "";
        render();
        break;
      case "import-parse":
        handlePasteParse();
        break;
      case "import-clear":
        ui.pasteText = "";
        ui.importPreview = null;
        ui.importDeckName = "";
        ui.importFileName = "";
        render();
        break;
      case "import-confirm":
        handleImportConfirm();
        break;
      case "import-cancel":
        ui.importPreview = null;
        ui.importFileName = "";
        render();
        break;
      case "import-backup":
        if (ui.importPreview && ui.importPreview.backup) applyBackupData(ui.importPreview.data);
        break;
      case "export-backup":
        handleExportBackup();
        break;
      case "fix-reminder": {
        if (!state.settings.reminderOn) {
          showToast("请先开启每日提醒");
          break;
        }
        syncDailyReminder(state.settings, { promptExact: true }).then((res) => {
          ui.lastReminderSyncAt = Date.now();
          ui.reminderStatus = res.message;
          updateReminderStatusDom();
          showToast(res.message, res.ok && res.exact !== false ? 2400 : 4200);
        });
        break;
      }
      case "restore-backup":
        document.getElementById("restore-file")?.click();
        break;
      case "rebuild-today": {
        if (!window.confirm("重建今日队列会清空今日学习计数，并按当前计划重新排队。学习进度不受影响。继续吗？")) break;
        resetToday(state, now);
        saveState(state);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        render();
        showToast("已重建今日队列");
        break;
      }
      case "restart-today": {
        restartToday(state, now);
        saveState(state);
        ui.modal = null;
        ui.screen = "learn";
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.summaryMasked = false;
        render();
        showToast("今天的学习已重新开始");
        break;
      }
      case "restart-all": {
        if (!window.confirm("确定要清空全部学习进度吗？所有单词都会变回新词，累计作答和连续学习天数清零。词库、单词、收藏和设置会保留。")) break;
        restartAllProgress(state, now);
        saveState(state);
        ui.modal = null;
        ui.screen = "learn";
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.summaryMasked = false;
        render();
        showToast("已清空学习进度，从头开始");
        break;
      }
      case "restart-deck": {
        const sel = document.getElementById("restart-deck");
        const deckId = sel && sel.value || state.settings.activeDeckId;
        const deck = state.decks.find((d) => d.id === deckId);
        if (!deck) {
          showToast("请先选择要清空的词库");
          break;
        }
        if (!window.confirm(`确定要清空「${deck.name}」的学习进度吗？该词库的所有单词会变回新词，对应作答统计一并扣除；词库、单词和收藏会保留。`)) break;
        restartDeckProgress(state, deckId, now);
        saveState(state);
        ui.modal = null;
        ui.screen = "learn";
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.summaryMasked = false;
        ui.deckLimit = 60;
        render();
        showToast(`已清空「${deck.name}」的学习进度`);
        break;
      }
      case "advance-reviews": {
        const n = advanceReviews(state, now);
        if (!n) {
          showToast("还没有可提前复习的已学单词，先学几个新词吧");
          break;
        }
        saveState(state);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.deckLimit = 60;
        ui.modal = null;
        ui.screen = "learn";
        const queued = state.today.queue.filter((it) => it && !it.done && it.type === "review" && !it.retry).length;
        renderModal2();
        render();
        showToast(queued ? `已提前排入 ${queued} 个复习词` : "今日复习名额已用完，请调高每日复习数");
        break;
      }
      case "plan-save":
        handlePlanSave();
        break;
      case "onboarding-confirm":
        handleOnboardingConfirm();
        break;
      default:
        break;
    }
  }
  document.addEventListener("click", (e) => {
    if (!state || restoring) return;
    const actionEl = e.target.closest ? e.target.closest("[data-action]") : null;
    if (actionEl) {
      handleAction(actionEl, e);
      return;
    }
    const card = e.target.closest ? e.target.closest("#card") : null;
    if (card && !card.classList.contains("peek-card") && !e.target.closest("button") && Date.now() >= suppressCardClickUntil) {
      card.classList.toggle("flipped");
      ui.flipped = card.classList.contains("flipped");
    }
  });
  var learnSwipe = null;
  var suppressCardClickUntil = 0;
  var SWIPE_IGNORE = "button, a, input, textarea, select";
  document.addEventListener(
    "touchstart",
    (e) => {
      learnSwipe = null;
      if (!state || ui.screen !== "learn") return;
      if (ui.modal || state.today && state.today.summaryGroup != null) return;
      if (!e.touches || e.touches.length !== 1) return;
      const target = e.target;
      const view = document.getElementById("view");
      if (!target || !view || !view.contains(target)) return;
      if (target.closest && target.closest(SWIPE_IGNORE)) return;
      const p = e.touches[0];
      learnSwipe = { x: p.clientX, y: p.clientY, t: Date.now() };
    },
    { passive: true }
  );
  document.addEventListener(
    "touchend",
    (e) => {
      const start = learnSwipe;
      learnSwipe = null;
      if (!start || !state || ui.screen !== "learn") return;
      const c = e.changedTouches && e.changedTouches[0];
      if (!c) return;
      const intent = swipeIntent(c.clientX - start.x, c.clientY - start.y, Date.now() - start.t);
      if (intent) suppressCardClickUntil = Date.now() + 400;
      if (intent) handleLearnSwipe(intent);
    },
    { passive: true }
  );
  document.addEventListener("touchcancel", () => {
    learnSwipe = null;
  });
  document.addEventListener("input", (e) => {
    if (!state) return;
    const el = e.target;
    if (el.id === "deck-search") {
      ui.deckQuery = el.value;
      ui.deckLimit = 60;
      scheduleWordListUpdate();
    } else if (el.id === "search-input") {
      ui.searchQuery = el.value;
      scheduleSearchResultsUpdate();
    } else if (el.id === "manual-word") {
      ui.manualDraft.word = el.value;
      ui.manualLookup = { status: "", word: "", source: "" };
      updateLookupStatusDom();
      scheduleLookup();
    } else if (el.id === "manual-phonetic") {
      ui.manualDraft.phonetic = el.value;
    } else if (el.id === "manual-meaning") {
      ui.manualDraft.meaning = el.value;
    } else if (el.id === "manual-example") {
      ui.manualDraft.example = el.value;
    } else if (el.id === "paste-text") {
      ui.pasteText = el.value;
    } else if (el.id === "import-deck-name") {
      ui.importDeckName = el.value;
    }
  });
  document.addEventListener("change", (e) => {
    if (!state) return;
    const el = e.target;
    if (el.id === "import-file") {
      const file = el.files && el.files[0];
      el.value = "";
      handleImportFile(file);
      return;
    }
    if (el.id === "restore-file") {
      const file = el.files && el.files[0];
      el.value = "";
      handleRestoreFile(file);
      return;
    }
    if (el.id === "manual-deck") {
      ui.manualDeckId = el.value;
      return;
    }
    if (el.dataset.change === "mapping") {
      handleMappingChange(el);
      return;
    }
    if (el.dataset.setting) {
      handleSettingChange(el);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!state) return;
    if (e.key === "Enter") {
      if (e.target.id === "manual-word") {
        e.preventDefault();
        runLookup();
      } else if (e.target.id === "deck-name-input") {
        e.preventDefault();
        handleDeckNameSave();
      } else if (e.target.id === "search-input") {
        e.preventDefault();
      }
    } else if (e.key === "Escape" && ui.modal && ui.modal.type !== "onboarding") {
      ui.modal = null;
      renderModal2();
    }
  });
  globalThis.__wordApp = {
    getState: () => state,
    getUi: () => ui,
    rebuildQueue: () => rebuildQueue(state, appNow())
  };
  boot();
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
