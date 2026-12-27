; Installer of the KriKas Player Central Server for Windows 10 and 11 (64 bits). Built by build.ps1.
[Setup]
AppId={{1F972758-DB65-4830-A4CD-142FC52E3372}
AppName=KriKas Player Central Server
AppPublisher=KriKas
AppVersion={#Version}
DefaultDirName={autopf}\KriKas Player Central Server
DisableProgramGroupPage=yes
DisableDirPage=auto
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputBaseFilename=krikasplayer-central-server-{#Version}-windows-x86_64
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
SetupIconFile=..\..\server\icons\app.ico
UninstallDisplayIcon={app}\server.exe

[Languages]
Name: "pt"; MessagesFile: "compiler:Languages\Portuguese.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[CustomMessages]
pt.Subtitles=Legendas em português feitas neste computador (descarrega cerca de 900 MB)
en.Subtitles=Portuguese subtitles made on this computer (downloads about 900 MB)
pt.Drivers=Procurar o controlador da placa gráfica no Windows Update, se faltar
en.Drivers=Look for the graphics driver in Windows Update, when it is missing
pt.Working=A preparar o servidor (pode demorar alguns minutos)...
en.Working=Preparing the server (this can take a few minutes)...
pt.Open=Abrir o web player
en.Open=Open the web player
pt.Ready=O web player está em:%n%n%1%n%nNeste computador abre sem avisos. Em cada um dos outros, instale primeiro o certificado deste servidor, uma só vez, em:%n%n%2%n%nAs apps não precisam deste passo.
en.Ready=The web player is at:%n%n%1%n%nOn this computer it opens without warnings. On each of the others, first install the certificate of this server, only once, from:%n%n%2%n%nThe apps do not need this step.
pt.Icon=KriKas Player Central Server (ícone junto ao relógio)
en.Icon=KriKas Player Central Server (icon next to the clock)
pt.Purge=Apagar também os filmes em cache e as definições?
en.Purge=Delete the cached films and the settings too?
pt.Failed=O servidor não ficou a funcionar. Os detalhes estão em %1
en.Failed=The server is not running. The details are in %1

[Tasks]
Name: "subtitles"; Description: "{cm:Subtitles}"
Name: "drivers"; Description: "{cm:Drivers}"

[InstallDelete]
Type: filesandordirs; Name: "{app}\web"
Type: filesandordirs; Name: "{app}\subtitles\whisper\bin"
Type: filesandordirs; Name: "{app}\subtitles\python"

[Files]
Source: "{#Package}\*"; DestDir: "{app}"; Excludes: "vc_redist.x64.exe"; Flags: recursesubdirs ignoreversion
Source: "{#Package}\vc_redist.x64.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall

[Icons]
Name: "{autoprograms}\KriKas Player Central Server"; Filename: "https://127.0.0.1:12470/"
Name: "{autoprograms}\{cm:Icon}"; Filename: "{app}\krikasplayer-tray.exe"

[Run]
Filename: "{tmp}\vc_redist.x64.exe"; Parameters: "/install /quiet /norestart"; StatusMsg: "{cm:Working}"; Flags: waituntilterminated
Filename: "{code:WebPlayer}"; Description: "{cm:Open}"; Flags: postinstall shellexec nowait skipifsilent

[UninstallRun]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\setup.ps1"" -Remove"; Flags: runhidden waituntilterminated; RunOnceId: "Remove"

[UninstallDelete]
Type: filesandordirs; Name: "{app}"

[Code]
// Written by the server once it has a certificate for the address of this computer.
function HttpsAddress: String;
var Text: AnsiString;
begin
  Result := '';
  if LoadStringFromFile(ExpandConstant('{commonappdata}\KriKas Player Central Server\config\stremio-server\https-address.txt'), Text) then
    Result := Trim(String(Text));
end;

// setup.ps1 leaves https-trusted.txt when the browsers of this computer accept the certificate.
function WebPlayer(Param: String): String;
begin
  if (HttpsAddress <> '') and FileExists(ExpandConstant('{app}\https-trusted.txt')) then Result := HttpsAddress + '/'
  else Result := 'http://127.0.0.1:11470/';
end;

procedure CurPageChanged(CurPageID: Integer);
var Http: String;
begin
  if (CurPageID <> wpFinished) or (HttpsAddress = '') then Exit;
  Http := HttpsAddress;
  StringChangeEx(Http, 'https://', 'http://', True);
  StringChangeEx(Http, ':12470', ':11470', True);
  WizardForm.FinishedLabel.Caption := FmtMessage(CustomMessage('Ready'), [HttpsAddress, Http + '/https']);
  WizardForm.FinishedLabel.Height := ScaleY(190);
  WizardForm.RunList.Top := WizardForm.FinishedLabel.Top + WizardForm.FinishedLabel.Height;
end;

function Script(Arguments: String): Boolean;
var Code: Integer;
begin
  Result := Exec('powershell.exe', '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{app}\setup.ps1') + '" ' + Arguments,
    '', SW_HIDE, ewWaitUntilTerminated, Code) and (Code = 0);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  // An update cannot replace the files while the server runs.
  if FileExists(ExpandConstant('{app}\setup.ps1')) then Script('-Stop');
  Result := '';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var Arguments: String;
begin
  if CurStep <> ssPostInstall then Exit;
  WizardForm.StatusLabel.Caption := CustomMessage('Working');
  Arguments := '';
  if WizardIsTaskSelected('subtitles') then Arguments := Arguments + ' -Subtitles';
  if WizardIsTaskSelected('drivers') then Arguments := Arguments + ' -Drivers';
  if not Script(Arguments) then
    SuppressibleMsgBox(FmtMessage(CustomMessage('Failed'), [ExpandConstant('{commonappdata}\KriKas Player Central Server\setup.log')]), mbError, MB_OK, IDOK);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usPostUninstall then
    if SuppressibleMsgBox(CustomMessage('Purge'), mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then
      DelTree(ExpandConstant('{commonappdata}\KriKas Player Central Server'), True, True, True);
end;
