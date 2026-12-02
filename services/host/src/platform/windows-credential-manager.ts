import { spawnSync } from 'node:child_process';
import { win32, join } from 'node:path';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import type { NativeCredentialEntry } from './credential-store.js';
export type WindowsCredentialRequest = {
  operation: string;
  service: string;
  account: string;
  value?: string;
};
export type WindowsCredentialRunner = (request: WindowsCredentialRequest) => {
  status: number | null;
  stdout: string;
  error?: Error;
};

// Static, auditable source only. EncodedCommand avoids PowerShell argument
// quoting; request/secret bytes are separate UTF-8 stdin, never interpolated.
// Windows 11 inbox PowerShell 5.1/.NET calls only inbox Credential Manager APIs.
// No redistributable/DLL copy, profiles, external modules or policy bypass.
const program = String.raw`
$ErrorActionPreference = 'Stop'
$PSModuleAutoLoadingPreference = 'None'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
try {
Import-Module -Name ([IO.Path]::Combine($PSHOME,'Modules','Microsoft.PowerShell.Utility','Microsoft.PowerShell.Utility.psd1')) -ErrorAction Stop
$framework=[Runtime.InteropServices.RuntimeEnvironment]::GetRuntimeDirectory()
$references=@([IO.Path]::Combine($framework,'System.dll'),[IO.Path]::Combine($framework,'System.Core.dll'),[IO.Path]::Combine($framework,'System.Runtime.Serialization.dll'),[IO.Path]::Combine($framework,'System.Xml.dll'))
Add-Type -ReferencedAssemblies $references -TypeDefinition @'
using System;
using System.Text;
using System.IO;
using System.Text.RegularExpressions;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Runtime.InteropServices;
public static class PovCredentials {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
 private struct CREDENTIAL {
  public uint Flags, Type;
  public string TargetName, Comment;
  public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
  public uint CredentialBlobSize;
  public IntPtr CredentialBlob;
  public uint Persist, AttributeCount;
  public IntPtr Attributes;
  public string TargetAlias, UserName;
 }
 [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
 [DllImport("advapi32.dll", EntryPoint="CredReadW", ExactSpelling=true, CharSet=CharSet.Unicode, SetLastError=true)]
 [return:MarshalAs(UnmanagedType.Bool)]
 private static extern bool CredRead(string target,uint type,uint flags,out IntPtr value);
 [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
 [DllImport("advapi32.dll", EntryPoint="CredWriteW", ExactSpelling=true, CharSet=CharSet.Unicode, SetLastError=true)]
 [return:MarshalAs(UnmanagedType.Bool)]
 private static extern bool CredWrite(ref CREDENTIAL value,uint flags);
 [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
 [DllImport("advapi32.dll", EntryPoint="CredDeleteW", ExactSpelling=true, CharSet=CharSet.Unicode, SetLastError=true)]
 [return:MarshalAs(UnmanagedType.Bool)]
 private static extern bool CredDelete(string target,uint type,uint flags);
 [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
 [DllImport("advapi32.dll", ExactSpelling=true)]
 private static extern void CredFree(IntPtr value);
 [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
 [DllImport("kernel32.dll", EntryPoint="LoadLibraryExW", ExactSpelling=true, CharSet=CharSet.Unicode, SetLastError=true)]
 private static extern IntPtr LoadLibraryEx(string file,IntPtr reserved,uint flags);
 [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
 [DllImport("kernel32.dll", ExactSpelling=true, CharSet=CharSet.Ansi)]
 private static extern IntPtr GetProcAddress(IntPtr library,string name);
 [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
 [DllImport("kernel32.dll", ExactSpelling=true)]
 private static extern bool FreeLibrary(IntPtr library);
 private static void Failure(int code) { throw new InvalidOperationException(code==5?"ACCESS_DENIED":code==1312?"SERVICE_UNAVAILABLE":"CREDENTIAL_OPERATION_FAILED"); }
 public static bool Capabilities() {
  IntPtr library=LoadLibraryEx(System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"advapi32.dll"),IntPtr.Zero,0x800);
  if(library==IntPtr.Zero)return false;
  try {foreach(string name in new[]{"CredReadW","CredWriteW","CredDeleteW","CredFree"})if(GetProcAddress(library,name)==IntPtr.Zero)return false;return true;} finally{FreeLibrary(library);}
 }
 public static string Read(string target) {
  IntPtr pointer;
  if(!CredRead(target,1,0,out pointer)){int code=Marshal.GetLastWin32Error();if(code==1168)return null;Failure(code);}
  try {CREDENTIAL item=(CREDENTIAL)Marshal.PtrToStructure(pointer,typeof(CREDENTIAL));
   if(item.CredentialBlobSize>1024)throw new InvalidOperationException("CREDENTIAL_OPERATION_FAILED");
   byte[] value=new byte[item.CredentialBlobSize];
   try{Marshal.Copy(item.CredentialBlob,value,0,value.Length);return new UTF8Encoding(false,true).GetString(value);}finally{Array.Clear(value,0,value.Length);}
  } finally {CredFree(pointer);}
 }
 public static void Write(string target,string user,string text) {
  byte[] value=Encoding.UTF8.GetBytes(text);IntPtr pointer=IntPtr.Zero;
  try {if(value.Length<1||value.Length>1024)throw new InvalidOperationException("INVALID_REQUEST");
   pointer=Marshal.AllocHGlobal(value.Length);Marshal.Copy(value,0,pointer,value.Length);
   CREDENTIAL item=new CREDENTIAL{Type=1,TargetName=target,UserName=user,CredentialBlob=pointer,CredentialBlobSize=(uint)value.Length,Persist=2};
   if(!CredWrite(ref item,0))Failure(Marshal.GetLastWin32Error());
  } finally {if(pointer!=IntPtr.Zero){for(int i=0;i<value.Length;i++)Marshal.WriteByte(pointer,i,0);Marshal.FreeHGlobal(pointer);}Array.Clear(value,0,value.Length);}
 }
 public static bool Delete(string target) {
  if(CredDelete(target,1,0))return true;int code=Marshal.GetLastWin32Error();if(code==1168)return false;Failure(code);return false;
 }
 [DataContract] public sealed class Request {
  [DataMember] public string operation;
  [DataMember] public string service;
  [DataMember] public string account;
  [DataMember] public string value;
 }
 [DataContract] public sealed class Response {
  [DataMember] public bool ok;
  [DataMember] public string value;
  [DataMember] public bool deleted;
  [DataMember(EmitDefaultValue=false)] public string code;
  [DataMember(EmitDefaultValue=false)] public string backend;
  [DataMember(EmitDefaultValue=false)] public int? credentialOperations;
 }
 // No request/response or secret is passed to PowerShell cmdlet parameters,
 // so module argument logging cannot capture a JSON conversion pipeline.
 public static void Run() {
  Response result;int? operations=null;
  try {
   string text=Console.In.ReadToEnd();if(text.Length>8192)throw new InvalidOperationException("INVALID_REQUEST");
   Request p;using(MemoryStream input=new MemoryStream(Encoding.UTF8.GetBytes(text))){p=(Request)new DataContractJsonSerializer(typeof(Request)).ReadObject(input);}
   if(p==null)throw new InvalidOperationException("INVALID_REQUEST");
   if(p.operation=="capabilities") {
    operations=0;if(!Capabilities())throw new InvalidOperationException("SERVICE_UNAVAILABLE");
    result=new Response{ok=true,backend="windows-credential-manager",credentialOperations=0};
   } else {
    if(!Regex.IsMatch(p.service??"","^PDF of View:[A-Za-z0-9][A-Za-z0-9._-]{0,63}$")||!Regex.IsMatch(p.account??"","^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$"))throw new InvalidOperationException("INVALID_REQUEST");
    string target=p.service+":"+p.account;result=new Response{ok=true};
    switch(p.operation) {
     case "get": operations=1;result.value=Read(target);break;
     case "set": if(String.IsNullOrEmpty(p.value)||Regex.IsMatch(p.value,"[\\x00\\r\\n]")||Encoding.UTF8.GetByteCount(p.value)>1024)throw new InvalidOperationException("INVALID_REQUEST");operations=1;Write(target,p.account,p.value);break;
     case "delete": operations=1;result.deleted=Delete(target);break;
     default:throw new InvalidOperationException("INVALID_REQUEST");
    }
    result.credentialOperations=operations;
   }
  } catch(Exception e) {result=new Response{ok=false,code=e.Message=="ACCESS_DENIED"?"ACCESS_DENIED":e.Message=="SERVICE_UNAVAILABLE"?"SERVICE_UNAVAILABLE":"CREDENTIAL_HELPER_FAILED",credentialOperations=operations};}
  using(MemoryStream output=new MemoryStream()){new DataContractJsonSerializer(typeof(Response)).WriteObject(output,result);Console.Out.Write(Encoding.UTF8.GetString(output.ToArray()));}
 }
}
'@
 [PovCredentials]::Run()
} catch {
 [Console]::Out.Write('{"ok":false,"code":"CREDENTIAL_HELPER_FAILED"}')
}
`;
export function windowsCredentialCommand(systemRoot: string) {
  if (!win32.isAbsolute(systemRoot) || /[\u0000\r\n]/.test(systemRoot))
    throw new Error('WINDOWS_SYSTEM_ROOT_REQUIRED');
  return {
    executable: win32.join(
      systemRoot,
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe',
    ),
    args: [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-EncodedCommand',
      Buffer.from(program, 'utf16le').toString('base64'),
    ],
  };
}
export function windowsCredentialEnvironment(
  temp: string,
  parent: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  if (
    typeof temp !== 'string' ||
    !win32.isAbsolute(temp) ||
    /[\u0000\r\n]/.test(temp)
  )
    throw new Error('WINDOWS_CREDENTIAL_PROFILE_REQUIRED');
  // Windows/libuv can restore omitted essential profile fields from the
  // parent. Set these explicitly so PowerShell startup caches cannot escape
  // the helper's owned temporary .pov-state directory into application bytes.
  const env: NodeJS.ProcessEnv = {
    PATH: '',
    TEMP: temp,
    TMP: temp,
    HOME: temp,
    USERPROFILE: temp,
    APPDATA: win32.join(temp, 'AppData', 'Roaming'),
    LOCALAPPDATA: win32.join(temp, 'AppData', 'Local'),
  };
  for (const name of ['SystemRoot', 'WINDIR'])
    if (parent[name]) env[name] = parent[name];
  return env;
}
export function runWindowsCredentialRequest(
  request: WindowsCredentialRequest,
): ReturnType<WindowsCredentialRunner> {
  const command = windowsCredentialCommand(process.env.SystemRoot ?? '');
  const parent = join(tmpdir(), '.pov-state');
  mkdirSync(parent, { recursive: true });
  const temp = mkdtempSync(join(parent, 'windows-credentials-'));
  const env = windowsCredentialEnvironment(temp);
  try {
    mkdirSync(env.APPDATA!, { recursive: true });
    mkdirSync(env.LOCALAPPDATA!, { recursive: true });
    const result = spawnSync(command.executable, command.args, {
      input: JSON.stringify(request),
      env,
      encoding: 'utf8',
      shell: false,
      windowsHide: true,
      timeout: 3000,
      killSignal: 'SIGKILL',
      maxBuffer: 16 * 1024,
    });
    return {
      status: result.status,
      stdout: result.stdout ?? '',
      ...(result.error ? { error: result.error } : {}),
    };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
export function windowsCredentialEntry(
  service: string,
  account: string,
  runner: WindowsCredentialRunner = runWindowsCredentialRequest,
): NativeCredentialEntry {
  if (
    !/^PDF of View:[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(service) ||
    !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(account)
  )
    throw new Error('INVALID_CREDENTIAL_NAMESPACE');
  const call = (operation: string, value?: string) => {
    const response = runner({
      operation,
      service,
      account,
      ...(value === undefined ? {} : { value }),
    });
    if (response.status !== 0 || response.error)
      throw new Error('WINDOWS_CREDENTIAL_HELPER_FAILED');
    let result;
    try {
      result = JSON.parse(response.stdout);
    } catch {
      throw new Error('WINDOWS_CREDENTIAL_HELPER_FAILED');
    }
    if (result?.ok !== true) {
      if (result?.code === 'ACCESS_DENIED')
        throw Object.assign(new Error('Credential access denied'), {
          code: 'AccessDenied',
        });
      throw Object.assign(new Error('WINDOWS_CREDENTIAL_HELPER_FAILED'), {
        code:
          result?.code === 'SERVICE_UNAVAILABLE'
            ? 'SERVICE_UNAVAILABLE'
            : 'CREDENTIAL_OPERATION_FAILED',
      });
    }
    return result;
  };
  return {
    async getPassword() {
      const value = call('get').value;
      if (value !== null && typeof value !== 'string')
        throw new Error('WINDOWS_CREDENTIAL_HELPER_FAILED');
      return value;
    },
    async setPassword(value) {
      call('set', value);
    },
    async deleteCredential() {
      const value = call('delete').deleted;
      if (typeof value !== 'boolean')
        throw new Error('WINDOWS_CREDENTIAL_HELPER_FAILED');
      return value;
    },
  };
}
