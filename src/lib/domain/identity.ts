export function uppercaseIdentity(value: string) {
  return value.normalize("NFKC").toLocaleUpperCase("it");
}
export function accountInput(input: Record<string, unknown>) {
  if(typeof input.username!=="string"||typeof input.password!=="string"||!["striker","defender"].includes(String(input.role))) throw new Error("Inserisci nome, password e ruolo.");
  const username=uppercaseIdentity(input.username).trim().replace(/\s+/g," ");
  const password=uppercaseIdentity(input.password).trim().replace(/\s+/g," ");
  if(!username||username.length>100||!password||password.length>100)throw new Error("Nome e password devono contenere da 1 a 100 caratteri.");
  return {username,password,role:input.role as "striker"|"defender"};
}
