import forge from 'node-forge';

// CCA India trust store — the 7 root certificates published by the Controller
// of Certifying Authorities (CCA), downloaded from https://cca.gov.in/root_certificate.html
// on 2026-12-11 and fingerprinted locally. Cross-checked against the fingerprints
// published by ssl.sh/CCADB and ishowpdf (both read from the same CCA files):
// 2022 and 2022 SPL match on SHA-256; 2002/2007/2011/2015 SPL match too.
// These are PUBLIC trust anchors (like a browser's root store). Embedding them
// lets the PDF signature checker validate an Indian government signature chain
// entirely in the browser, with no upload and no network call.
// Older roots are kept on purpose: a certificate issued in 2019 was vouched for
// by the authority valid in 2019, and the document it signed is still genuine.
// (Same rule SignValid documents: expired authorities are honoured for their period.)

export interface CcaRootMeta {
  name: string;
  validFrom: string; // ISO date
  validTo: string; // ISO date
  sha256: string; // colon-separated SHA-256 fingerprint of the DER
  derBase64: string;
}

export const CCA_ROOTS: CcaRootMeta[] = [
  {
    name: 'CCA India',
    validFrom: '2002-07-05',
    validTo: '2009-07-04',
    sha256: 'A9:D0:1A:3B:C0:BF:CB:43:6C:3E:AD:39:81:88:69:B9:1F:13:3E:D4:01:EA:2E:B2:CD:BD:39:05:53:CD:0A:1F',
    derBase64: 'MIIDGTCCAgGgAwIBAgICJzkwDQYJKoZIhvcNAQEFBQAwNTELMAkGA1UEBhMCSU4xEjAQBgNVBAoTCUluZGlhIFBLSTESMBAGA1UEAxMJQ0NBIEluZGlhMB4XDTAyMDcwNTA3MDI0OFoXDTA5MDcwNDA3MDI0OFowNTELMAkGA1UEBhMCSU4xEjAQBgNVBAoTCUluZGlhIFBLSTESMBAGA1UEAxMJQ0NBIEluZGlhMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqtRUuXxzvxd6Cy+Fqwc4PXaGN5gMyBVS3i/GnQk1SJx1Hb7HBTrRz8fbUQM86/ajZ9aTtmkpuMFHhRq0+fHk42Hh6JHqgoP+L/PUf937t9dh67BM7kHjbo082UrgVpxCcJxahyXP978qsHnLCd4dIucLzIALYRj6KJY/0caGwXWyj4D/XIOncxAfA9smFjlhz9s2OivlpYqoydbBDV0DsnSzbhyQ2LzVYZJ4o9cUb3AG84aMxj+uXpmwcX8j/KpIU+L/VWFbyBdHQvLBgHn+fXQOqEVQaeDg6dkddaTBRGIR3h8KDbKVmDGMma5+Xg7aiQ+EFNdbgDc/V8xw7HIyBQIDAQABozMwMTAPBgNVHRMBAf8EBTADAQH/MBEGA1UdDgQKBAhKxgkUJ/Ze5zALBgNVHQ8EBAMCAQYwDQYJKoZIhvcNAQEFBQADggEBAERwE/tWd5eIgvyMNMEpbhNtDqzls23QIdn6+uvuJo7sbEdGBzk+NTRJ/xbrcRDCQaZrDJhMJ7/woJSFQlxyg/NHY0AKvZmj2EoCT0oiY8I8cAE0vjIpzMTD5muykFVnhXeo0m8oR9sSkBfDPfUvL5YyiAx5eZEoqy9g7yxw8iTtMQ1JTlkl8AKzaw2dfbdQ+9Ia7GkwH74MNTs8MSrFzshuwwPjNHUqarX1XbjBCGhBHfh3y1nI1O/2T5jDWZSI6kF9lcJkQ819SmJbu71/OcAP+YqyOEJyh0tmTeQxpAYQI2VgZx6ybCXg8srykyUNqNluXX1+UBkXW+nOdFkLZiU=',
  },
  {
    name: 'CCA India 2007',
    validFrom: '2007-06-13',
    validTo: '2015-07-04',
    sha256: 'F3:75:E2:F7:7A:10:8B:AC:C4:23:48:94:A9:AF:30:8E:DE:CA:1A:CD:8F:BD:E0:E7:AA:A9:63:4E:9D:AF:7E:1C',
    derBase64: 'MIIDIzCCAgugAwIBAgICJ4AwDQYJKoZIhvcNAQEFBQAwOjELMAkGA1UEBhMCSU4xEjAQBgNVBAoTCUluZGlhIFBLSTEXMBUGA1UEAxMOQ0NBIEluZGlhIDIwMDcwHhcNMDcwNjEzMDcwMjQ4WhcNMTUwNzA0MDcwMjQ4WjA6MQswCQYDVQQGEwJJTjESMBAGA1UEChMJSW5kaWEgUEtJMRcwFQYDVQQDEw5DQ0EgSW5kaWEgMjAwNzCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBAN+Px8pKnNJH4o4ygp5R6QgJd/y3fid7Tl1r+Ihv6AvjwDabgOnlMLBU96Yw/jdqWEvUeF9UnrE+eT0PE1fiRpU6HVxhNYLt9cO0sFJoqPgGK55RS8JYBfTLmWesmiEtOdD4z5iImx999bG2wENQg4Otq/3W1vr89Q/GTadKBZWeuFpZMVQNuMm8N0KSOwPT9DrcL034LkYZrQcaJWtjVeb2Xc1G25VJlblnjUTuyfhtyozJDZr2LmffeZPHQjhkKsdROaQFltu+pQgP1BC178HHigzS0pz/yTHlUVkNK0DiiSf2ldux5KEr0LVDRNjen5bama2a2HzcI5C0BSbSjO0CAwEAAaMzMDEwDwYDVR0TAQH/BAUwAwEB/zARBgNVHQ4ECgQITx7AWCfYuOQwCwYDVR0PBAQDAgEGMA0GCSqGSIb3DQEBBQUAA4IBAQByhk9IgujF8Nm4sEczGe/LBoGotqyHw7lJlZIqgVjXK46iuCegTBNQnRy1cUxiUYiWDHL/C2DENeH4JW65weGnVjr+huNNwKva1Cpwm61andgl0bqF38Ib6zTWCHcDMGR/1vYRCY2tfp55f5ubo5RE4HS3t4nK7ARfi8/i6+NG2zb3nTGuhnSpne3ccE/TM1wwhiCuMsEsjyc0tndeABqSir6I2Thb1MNauA+TJNYqrjBIQfZjJc9Nhymes6v09KxHhFkqz/3tr5QNUAAnM3Pud+bjSbinTCbBzpFqF7LSQbWpmt3YTdXjELXSPcX00QzdvKyX0pdY6FgWBZrGrb1q',
  },
  {
    name: 'CCA India 2011',
    validFrom: '2011-03-11',
    validTo: '2016-03-11',
    sha256: '2D:66:A7:02:AE:81:BA:03:AF:8C:FF:55:AB:31:8A:FA:91:90:39:D9:F3:1B:4D:64:38:86:80:F8:13:11:B6:5A',
    derBase64: 'MIIDIzCCAgugAwIBAgICJ44wDQYJKoZIhvcNAQELBQAwOjELMAkGA1UEBhMCSU4xEjAQBgNVBAoTCUluZGlhIFBLSTEXMBUGA1UEAxMOQ0NBIEluZGlhIDIwMTEwHhcNMTEwMzExMDY0ODUyWhcNMTYwMzExMDY0ODUyWjA6MQswCQYDVQQGEwJJTjESMBAGA1UEChMJSW5kaWEgUEtJMRcwFQYDVQQDEw5DQ0EgSW5kaWEgMjAxMTCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBAIcKHg65oKggmBq4ehX2R/G/0sYn5BJqlgRndc2MxuP03crVxBw17k3p5CLUlzjXrGNpSMB8eWK/xyJJW0bB8RgUThgdLKVakriFFa8XVhOOnxYOIpaBhHkjQuxP3q/2v4lPAF7m1wjSlZSaEywEEYPvkY8IVax6VkSbxfTUF+vkd02U4UFYEemiqgmGLSYhIPXAzMMVzEwJu93c9VIDeWCPPHk6JTQjh0h18kFwTRowCIZ1zlgZqNcVfiPy50m+//5XUnhC8yZ33Xr3YuXLXZYzlJO7xBoWrwhX65zl9yN0jekdC7GKlHOZEZHFaKDxig2BrbRRaG5JhgAGUk4pQ+cCAwEAAaMzMDEwDwYDVR0TAQH/BAUwAwEB/zARBgNVHQ4ECgQITQeoY/LbHN8wCwYDVR0PBAQDAgEGMA0GCSqGSIb3DQEBCwUAA4IBAQBuFNog8khrZP8qdM1WtcU5D35hHzVZGx0obSN0nXi/q62JALlwhfXoFD7k7J+WZFzSsSIgowic6AxLaCiOVQW/PuBO2tic0G4g7P56O8I2R5fYKwizrsLR5gg/Sug6P1b14OU/8mm2eRLg8Dm3GOzS6YQOGDgWikk7b1fVOTu/E/DAp83yPR5skad3Y7yr2VY4D0q5GcArjPuXH8an7IbO043j0ft10fH3pmPEz+ixpJJFaPLojLGtfi0g+7ilVO3KDY8yHWimMW6wyJ7V+r8Gm28pfXoDSb8re1mTFMXqy/FMKYIOKe6KVHw8zVWCJXIOcU4leE3TTllAys7zmdGi',
  },
  {
    name: 'CCA India 2014',
    validFrom: '2014-03-05',
    validTo: '2024-03-05',
    sha256: '60:10:9B:C6:C3:83:28:59:8A:11:2C:7A:25:E3:8B:0F:23:E5:A7:51:1C:B8:15:FB:64:E0:C4:FF:05:DB:7D:F7',
    derBase64: 'MIIDIzCCAgugAwIBAgICJ60wDQYJKoZIhvcNAQELBQAwOjELMAkGA1UEBhMCSU4xEjAQBgNVBAoTCUluZGlhIFBLSTEXMBUGA1UEAxMOQ0NBIEluZGlhIDIwMTQwHhcNMTQwMzA1MTAxMDQ5WhcNMjQwMzA1MTAxMDQ5WjA6MQswCQYDVQQGEwJJTjESMBAGA1UEChMJSW5kaWEgUEtJMRcwFQYDVQQDEw5DQ0EgSW5kaWEgMjAxNDCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBAN7IUL2K/yINrn+sglna9CkJ1AVrbJYBvsylsCF3vhStQC9kb7t4FwX7s+6AAMSakL5GUDJxVVNhMqf/2paerAzFACVNR1AiMLsG7ima4pCDhFn7t9052BQRbLBCPg4wekx6j+QULQFeW9ViLV7hjkEhKffeuoc3YaDmkkPSmA2mz6QKbUWYUu4PqQPRCrkiDH0ikdqR9eyYhWyuI7Gm/pc0atYnp1sru3rtLCaLS0ST/N/ELDEUUY2wgxglgoqEEdMhSSBL1CzaA8Ck9PErpnqC7VL+sbSyAKeJ9n56FttQzkwYjdOHMrgJRZaPb2i5VoVo1ZFkQF3ZKfiJ25VH5+8CAwEAAaMzMDEwDwYDVR0TAQH/BAUwAwEB/zARBgNVHQ4ECgQIQrjFz22zV+EwCwYDVR0PBAQDAgEGMA0GCSqGSIb3DQEBCwUAA4IBAQAdAUjv0myKyt8GC1niIZplrlksOWIR6yXLg4BhFj4ziULxsGK4Jj0sIJGCkNJeHl+Ng9UlU5EI+r89DRdrGBTF/I+g3RHcViPtOne9xEgWRMRYtWD7QZe5FvoSSGkW9aV6D4iGLPBQML6FDUkQzW9CYDCFgGC2+awRMx61dQVXiFv3Nbkqa1Pejcel8NMAmxjfm5nZMd3Ft13hy3fNF6UzsOnBtMbyZWhS8Koj2KFfSUGX+M/DS1TG2ZujwKKXCuKq7+67m0WF6zohoHJbqjkmKX34zkuFnoXaXco9NkOi0RBvLCiqR2lKfzLM7B69bje+z0EqnRNo5+s8PWSdy+xt',
  },
  {
    name: 'CCA India 2015 SPL',
    validFrom: '2015-01-29',
    validTo: '2025-01-29',
    sha256: 'C3:4C:5D:F5:30:80:07:8F:FE:45:B2:1A:7F:60:04:69:91:72:04:F4:F0:29:3F:1D:72:09:39:3E:52:65:C0:4F',
    derBase64: 'MIIDKzCCAhOgAwIBAgICJ7UwDQYJKoZIhvcNAQELBQAwPjELMAkGA1UEBhMCSU4xEjAQBgNVBAoTCUluZGlhIFBLSTEbMBkGA1UEAxMSQ0NBIEluZGlhIDIwMTUgU1BMMB4XDTE1MDEyOTExMzY0M1oXDTI1MDEyOTExMzY0M1owPjELMAkGA1UEBhMCSU4xEjAQBgNVBAoTCUluZGlhIFBLSTEbMBkGA1UEAxMSQ0NBIEluZGlhIDIwMTUgU1BMMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAl9c2iT03QQ6RP2sgX/w6fjtaXS/DDIdTPBiiyGFzDQgOVh7SbmClV2Xc/s9Qhg9aTqtiiwTKVu/h0Z6udK2q+j9BWNFVcHA+RckbgHP8CIjki3KoCrUpV7CtCpFBGpxfUH2sFxolWyHwlSvn3zesNPMHsPEdwRPvey46xalhkLJ4X1RQPLNaVWO2yxCjb/sN9Lbv5gjeohC/dpd/6tmW0dTDcwJxtKmwrKwfFyClR0bWRAI4mb7LFHj+5l/Ef91v6apHFJAR2B2AwBXUjKCZ4xkOCg/MGgic1FMHAOAfSb+CgkzPm9hu09QRABJsD31gZ0qMUNvyL+C5eYeDw1zCOQIDAQABozMwMTAPBgNVHRMBAf8EBTADAQH/MBEGA1UdDgQKBAhMEXCqj90fBzALBgNVHQ8EBAMCAQYwDQYJKoZIhvcNAQELBQADggEBAC28jBXKNO1MKCK74VMlSzqXqe0moqSrTfsKEm7nNeZnDhiBYjalzMLfGuVoAYFOs5nURxUSnXbpoaYTHbD/fbtX4+9Zm8g7UGnGYzqsoMHlkOhkKVxIQWk3rDu73eNVxteSDZWDsChXwqOplqfK3kwemv8+pS4nXttmZyeF76uKXHN8iM1HZvCdg8yEj+Ip9B9Bb7f1IQ31lFZR4/z/E1i3nwPuKZ/SAbBinpS9GYZaQ/pqiYGw6lwYh8qAlfvtAb8RGt+VFK4u4q/NkZC6syfDbxDY2Q60pXRsgbdfGcz+J06zRZhYGJxXxJJyEs+ngjnV4RCXCoYwRYVjqGtNmvw=',
  },
  {
    name: 'CCA India 2022',
    validFrom: '2022-02-02',
    validTo: '2042-02-02',
    sha256: '9A:3F:D3:17:67:98:E8:42:DD:CB:12:C2:62:F1:1C:FA:CC:A7:0A:8B:84:C6:EA:6F:DA:30:84:2A:95:A9:4C:D8',
    derBase64: 'MIIFNDCCAxygAwIBAgIQdiQz69smdlqFYM0KqC/hFzANBgkqhkiG9w0BAQsFADA6MQswCQYDVQQGEwJJTjESMBAGA1UEChMJSW5kaWEgUEtJMRcwFQYDVQQDEw5DQ0EgSW5kaWEgMjAyMjAeFw0yMjAyMDIxMjA0MzdaFw00MjAyMDIxMjA0MzdaMDoxCzAJBgNVBAYTAklOMRIwEAYDVQQKEwlJbmRpYSBQS0kxFzAVBgNVBAMTDkNDQSBJbmRpYSAyMDIyMIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAv3EBudWC8HY0oSwtJZCqpjQTGpEewl3EdDqUORV0qoFp78mdR/vuATXI83G7nF9RLvmNjgQgKr/bMx6gPO4Y57bMjAsgwEzleFclZka/sqc68iN5rS3huhrCX6MEINLyDOQ71MRA7GJCaNL6E3j1438eTu011mlikeZYBdkhvfpAVjCw90w8wcWDmqx66Y561T/RiXyz2uEhBBZAD43gV58eXStOeOTwAzEZYMrmp232GfmQKabYRfdIRus1avyuGea2nICEsRHE8M2tdzwpGP7oIy2qHBFJJ+3AwmwQA4DjmDkJtCD+58awohQavRNhqjsGD+ZifG3VR4i6WrKv8OWqZzcZj3g3Elr5+fRMlz1GSqkWPBw1Ev8KWTHazSUKF7OMxm3XzyXxQnw7fZF9GOVtx3adpfRPqYGgtbOP34EVkz4wsHvNMrvUrYcKymdOrnkTjlX26fIHUJpKGYkLk9q0jhMNKs4Rn8lj4pJ7YF33/ND4bjpV0ex1EAQz0iZvT37OnxNiuAZ/+4Djf075UuNX2ecWnadOrN1r8NAParZIwUoSUnWhU8TqAWWRqzFURHUZuOMQcA0geg4c9zqtBoUPgtQksbIAEsEXmDuRpwSIFjEkK11f5Eemfmfdg37KyIjQ67TRTmBA+kT9Q5JIm/e7m1ILg/HKckgLUOCnAMsCAwEAAaM2MDQwDwYDVR0TAQH/BAUwAwEB/zARBgNVHQ4ECgQITjtINlziX30wDgYDVR0PAQH/BAQDAgEGMA0GCSqGSIb3DQEBCwUAA4ICAQCdbE8d1c1DysKtrtYlApYIXTlY3N2XHNQ6gKoaVWsKa1TJ/ovrT+FV3bmQLet3aSoEG6pTe/vLZSg8WiF7cn7WuF4XlQS3yA2Uu8/cg/S4owqhQJp6K/Xg6UoSBad9Kog1H8deOfV8Nmb8a89zB4Yf8/AepId+Lr/3I6O7iub+PUT2QBXnksa+cf0yf+49GhyMCILZvctNSQd4Vxr9EgRvBARTrAgNQ9sEOJ6myOz4iTFR7T2pIFP8Cp15e8jEVI1q4IuHu3XlwJNk9f5k3gbwrzoy9P5rP8voQU3u9wh62JZa9U63b+u/Ur1tsKb5Lx0YUedtHvpIiIRurEPxumW0twjrx8TrAcXRrViSL7dsXAoYC0dXo154EE8jBAzgIIur7tJizxgXDEn4i2pu8Yd615YML9ii5BooEJ2j6fQ0nzyPRmx1Egw2Fjlgzzceai4TUOcaCKab86yyu5MZIp+BiPR840nw5MggbRgYH2nFRBA70toVm4VFlbZs3reGmaICm4ST6R395OxYS1iYBm5kXm9tLb4pkIhUxrkgyuiwE+DsWceBjHAYaXnCgUGKtiG9tfBMUw3fChoPb9L1yKdNof3zXDdTloMqEpO4BFrmjco8kt1v0LUQPhNZmQP4nqd4Hqx2384nPmWDXbQ+eePyxRteYGY0hJeDLVpyeYG8VQ==',
  },
  {
    name: 'CCA India 2022 SPL',
    validFrom: '2022-09-20',
    validTo: '2042-09-20',
    sha256: 'B7:24:68:9B:79:B2:EF:94:21:EF:8F:5C:C7:33:EB:09:38:51:B1:70:EE:71:51:77:00:5A:09:F2:26:D8:C9:1A',
    derBase64: 'MIIFPDCCAySgAwIBAgIQYoKBxu6+xz94CH5f9Y9J9DANBgkqhkiG9w0BAQsFADA+MQswCQYDVQQGEwJJTjESMBAGA1UEChMJSW5kaWEgUEtJMRswGQYDVQQDExJDQ0EgSW5kaWEgMjAyMiBTUEwwHhcNMjIwOTIwMDkxODE5WhcNNDIwOTIwMDkxODE5WjA+MQswCQYDVQQGEwJJTjESMBAGA1UEChMJSW5kaWEgUEtJMRswGQYDVQQDExJDQ0EgSW5kaWEgMjAyMiBTUEwwggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAwggIKAoICAQDMA++VJxEXN+coznBAEf0dz+8DBj9SpEQGoehjxoDnD+WYEBAXnap2lh5yE7/wlpHUQ7hJ54JsqLBZQGkM0pk35bkvvcf2wAGSdK0KRilNeFDmVdduqAUJUlmNeL0ufIufsSBEusOWKK6VvQHxiZ0qoyoeqV+CpnDm8I2IE0WBSbaotXtGWSyBLNDCEH3lRA9GQDOZ5Utc8soR2YVwbQSicGoyAC1PiPah7LY6nZCbBjc63r22dE+Cm1TGeqEb0ZUdhHl051WqEGXXmtQNfytdNP+VdKU1nrYEcQ5BeGMaWA5bHkO2ERldI5F55pX06hUxwjL39H6JVX5/0I+bBiPsZiCpea2gKozNBg+MBWLqyBUzFRVhLfdCPB6tm9EKHgrlP6rsWrjgZ5FcREmerCYs7HIYeemiI0UO4X8rqpobT3rL7mWALB2plyFaBdiUWW1r87eZQDEeYWavOhNITYNc31FG3Kn8DANF3IhNeYmUDzG7/M1XyGycqBmXG7tVVXezO1GbgfM0SYlkVFRDOD6u9Tf0lR1MfjrJpMB+JdIJlimMM5G6LGia7+3Nlll8SJ0DhW49FdKlLB92iXuOok4iwPzyFKg8Eax/9iN9TxMadYxbpKkePL9DpL/ymRvpGDkPaurqUP77smtB8Jlf7bx8SB9DWVjVqsgvemN+DZfNawIDAQABozYwNDAPBgNVHRMBAf8EBTADAQH/MBEGA1UdDgQKBAhIEoydvDOh6jAOBgNVHQ8BAf8EBAMCAQYwDQYJKoZIhvcNAQELBQADggIBADYv91JbnwU+Ih5gNzZSJY0yJkYk4tbBBsCZDivmZknCTbM8B9j/hEZcfXZCTbP6GCGkrxVx8aDl7E1s5DGmdO7x5R+dxrLD2B4+ORhDetlMYd22mopVnzqY5UdaQ8u16JNEp/m75UqT5NvcgtE+/s1Hr+3lhWKKvN7u9PxDSIoMT/I0/sje9fWwjeX29nzqHTw7hYTLCIeQv8c9+wGBFAAFArUq0MaI6jxIav10DKeHptycUHwMNyzP9hh7G4nHo+lEIT0/jWIrjv53+aVFLdAvBKQ2jyAKd/OhuQFCue3zMVMoTQ7Zl9HZk72CkBecaZhHnEzqjpOzueCweK0h27IvwED7scudpOPnY7ml6fEFdpHXZXcVz8TZbqirkHTLepfAOUBcyuadAKkOR+m5uU1UKkESexaY2yVEdWcVAeCM6p6FXlFeRMEebMbppkPeSFUPMRA9mhsUTOk5sbnGN2TVkSfUpcUMoQgz2bSqvGyR7sAZ9Un457swjwEEEnzijdMvd9YDj1wRq+tsq38zq5IaE50VMMXeBoVz2/2Bn8Mrp8kN7XIkrCui8wjclnG9BB1SbwjXPhE+7zE6GKh+oIRZua2RkamTpjwe+2oSihGVFeD7pSMh/Pgyxg1lxSVDKvbBdxNrBpot2OQN35+DkAU2exJMtUYAvzdPVx9d2elo',
  },
];

let caStore: forge.pki.CAStore | null = null;
let rootCerts: forge.pki.Certificate[] | null = null;

function loadRoots(): forge.pki.Certificate[] {
  if (rootCerts) return rootCerts;
  rootCerts = CCA_ROOTS.map((r) => {
    const der = forge.util.decode64(r.derBase64);
    const asn1 = forge.asn1.fromDer(der);
    return forge.pki.certificateFromAsn1(asn1);
  });
  return rootCerts;
}

export function getCcaCaStore(): forge.pki.CAStore {
  if (!caStore) caStore = forge.pki.createCaStore(loadRoots());
  return caStore;
}

function certCn(c: forge.pki.Certificate): string {
  const a = c.subject.getField('CN');
  return (a?.value as string) || '';
}

export interface CcaChainResult {
  trusted: boolean;
  rootName: string; // e.g. 'CCA India 2022' when the chain reaches a CCA root
  detail: string; // plain-language reason
}

/**
 * Validate a PKCS#7 certificate chain against the CCA India roots.
 * `chain` is the leaf-first certificate list from the signature (node-forge certs).
 * `signingTime` — when given, certificate validity is checked AT SIGNING TIME,
 * not now: a certificate that has since expired (or a root superseded since) still
 * validates a document signed while it was valid. Without it, validity is checked now.
 * Revocation is NOT checked here (node-forge leaves it TODO; a network OCSP/CRL
 * lookup is a separate, opt-in step) — the result says so honestly.
 */
export function verifyCcaChain(chain: forge.pki.Certificate[], signingTime?: Date | null): CcaChainResult {
  if (!chain || chain.length === 0) {
    return { trusted: false, rootName: '', detail: 'No certificates embedded in the signature — the chain cannot be checked.' };
  }
  // Which CCA root does this chain lead to? The topmost certificate's issuer
  // names the root (roots themselves are almost never embedded in signatures).
  const top = chain[chain.length - 1];
  const issuerCn = (top.issuer.getField('CN')?.value as string) || '';
  const roots = loadRoots();
  let rootName = '';
  for (const r of roots) {
    if (certCn(r) === issuerCn) { rootName = r.name; break; }
  }
  // If the root itself IS in the chain, match by fingerprint (stronger).
  if (!rootName) {
    for (const c of chain) {
      const der = forge.asn1.toDer(forge.pki.certificateToAsn1(c)).getBytes();
      const fp = forge.md.sha256.create().update(der).digest().toHex().toUpperCase();
      const fpColon = fp.replace(/(..)(?=..)/g, '$1:');
      const hit = CCA_ROOTS.find((r) => r.sha256.replace(/:/g, '') === fp);
      if (hit) { rootName = hit.name; break; }
      void fpColon;
    }
  }
  try {
    forge.pki.verifyCertificateChain(getCcaCaStore(), chain, {
      validityCheckDate: signingTime || new Date(),
    });
    return {
      trusted: true,
      rootName: rootName || 'CCA India',
      detail: signingTime
        ? `Chain verified to ${rootName || 'a CCA India root'} — every certificate was valid at signing time (${signingTime.toISOString().slice(0, 10)}). Revocation was not checked (needs a network lookup).`
        : `Chain verified to ${rootName || 'a CCA India root'}. Revocation was not checked (needs a network lookup).`,
    };
  } catch (e: any) {
    const msg = (e?.message as string) || 'Chain validation failed.';
    const code = (e?.error as string) || '';
    if (code === 'certificate_expired' || /expired|not valid yet/i.test(msg)) {
      return { trusted: false, rootName, detail: `A certificate in the chain was not valid at the checked date (${(signingTime || new Date()).toISOString().slice(0, 10)}). If the document was signed while it was valid, check against the signing date instead — an expired certificate does not make an old document fake.` };
    }
    if (code === 'unknown_ca' || /not trusted/i.test(msg)) {
      return { trusted: false, rootName, detail: 'The chain does not lead to a CCA India root. The signature may be self-signed, from another country, or from a CA outside the Indian CCA hierarchy — Adobe would report this as “Validity Unknown” for the same reason.' };
    }
    return { trusted: false, rootName, detail: `Chain validation failed: ${msg}` };
  }
}
