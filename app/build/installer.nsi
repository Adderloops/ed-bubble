; ED BUBBLE · instalador para Windows (NSIS)
; Lo compila scripts/make-installer.js con: VERSION, SRC (carpeta win-unpacked), OUTFILE, ICON.
; Instalación por usuario (sin permisos de administrador) en %LOCALAPPDATA%\Programs\ED BUBBLE.

Unicode true
SetCompressor /SOLID lzma
RequestExecutionLevel user

!define APPNAME "ED BUBBLE"
!define EXE "ED BUBBLE.exe"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\EDBUBBLE"

Name "${APPNAME} ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\${APPNAME}"
InstallDirRegKey HKCU "Software\EDBUBBLE" "InstallDir"
BrandingText "ED BUBBLE ${VERSION} · Adder"

!include "MUI2.nsh"
!include "FileFunc.nsh"

!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "$(WELCOME_TITLE)"
!define MUI_WELCOMEPAGE_TEXT "$(WELCOME_TEXT)"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "$(FINISH_RUN)"
; idioma del instalador: en una instalación normal pregunta (español / English); en una actualización automática (/S) no sale ninguna ventana
!define MUI_LANGDLL_ALWAYSSHOW
!define MUI_LANGDLL_REGISTRY_ROOT HKCU
!define MUI_LANGDLL_REGISTRY_KEY "Software\EDBUBBLE"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "English"

LangString WELCOME_TITLE ${LANG_SPANISH} "Instalar ${APPNAME} ${VERSION}"
LangString WELCOME_TITLE ${LANG_ENGLISH} "Install ${APPNAME} ${VERSION}"
LangString WELCOME_TEXT ${LANG_SPANISH} "ED BUBBLE es una ventana para tu segunda pantalla que muestra en vivo los datos de Elite Dangerous y pulsa por ti las teclas de tus controles.$\r$\n$\r$\nEs una versión de prueba (beta). Al terminar, abre la sección Controles de la app y sigue la guía.$\r$\n$\r$\nPulsa Siguiente para continuar."
LangString WELCOME_TEXT ${LANG_ENGLISH} "ED BUBBLE is a window for your second screen that shows live Elite Dangerous data and presses your game controls' keys for you.$\r$\n$\r$\nThis is a test (beta) version. When it finishes, open the Controls section of the app and follow the guide.$\r$\n$\r$\nClick Next to continue."
LangString FINISH_RUN ${LANG_SPANISH} "Abrir ED BUBBLE"
LangString FINISH_RUN ${LANG_ENGLISH} "Open ED BUBBLE"

Function .onInit
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
FunctionEnd

VIProductVersion "${VERSION4}"
VIAddVersionKey /LANG=${LANG_SPANISH} "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=${LANG_SPANISH} "FileDescription" "Instalador de ${APPNAME}"
VIAddVersionKey /LANG=${LANG_SPANISH} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_SPANISH} "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_SPANISH} "CompanyName" "Adder"
VIAddVersionKey /LANG=${LANG_SPANISH} "LegalCopyright" "© Adder · GPLv3"
VIAddVersionKey /LANG=${LANG_ENGLISH} "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "FileDescription" "${APPNAME} installer"
VIAddVersionKey /LANG=${LANG_ENGLISH} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "CompanyName" "Adder"
VIAddVersionKey /LANG=${LANG_ENGLISH} "LegalCopyright" "© Adder · GPLv3"

Section "ED BUBBLE" SecMain
  SectionIn RO
  ; cerrar la app si está abierta (actualización)
  nsExec::Exec 'taskkill /IM "${EXE}" /F'
  Sleep 500
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar ED BUBBLE.exe"

  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}.lnk" "$INSTDIR\${EXE}"

  WriteRegStr HKCU "Software\EDBUBBLE" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "Adder"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Desinstalar ED BUBBLE.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" "$0"
  ; actualización automática (instalador en modo silencioso /S): vuelve a abrir la app
  IfSilent 0 +2
  Exec '"$INSTDIR\${EXE}"'
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM "${EXE}" /F'
  Sleep 500
  Delete "$DESKTOP\${APPNAME}.lnk"
  Delete "$SMPROGRAMS\${APPNAME}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\EDBUBBLE"
  ; los ajustes y el registro (%APPDATA%\ed-bubble-app) se conservan
SectionEnd
