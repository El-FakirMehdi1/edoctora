interface UserInfo {
  nom: string;
  prenom: string;
  email: string;
  pathPhoto: string | undefined | null;
  groups: string[];
  misc: object | undefined;
}

export default UserInfo;
