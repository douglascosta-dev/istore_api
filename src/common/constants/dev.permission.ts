export const DevPermissions: string[] = [
  /* AUTH */
  'login:auth',
  'refresh:auth',
  'logout:auth',
  'forgot-password:auth',
  'reset-password:auth',

  /* USERS */
  'create:user',
  'read:user',
  'update:user',
  'delete:user',

  /* CELLPHONES */
  'create:cellphone',
  'read:cellphone',
  'update:cellphone',
  'delete:cellphone',

  /* ADDRESS */
  'create:address',
  'read:address',
  'update:address',
  'delete:address',

  /* ROLES */
  'create:role',
  'read:role',
  'update:role',
  'delete:role',

  /* PERMISSIONS */
  'create:permission',
  'read:permission',
  'update:permission',
  'delete:permission',

  /* ROLE PERMISSIONS */
  'read:role-permission',

  /* PRODUCTS */
  'create:product',
  'read:product',
  'update:product',
  'delete:product',

  /* CATEGORIES */
  'create:category',
  'read:category',
  'update:category',
  'delete:category',

  /* CART */
  'create:cart',
  'read:cart',
  'update:cart',
  'delete:cart',

  /* ORDERS */
  'create:order',
  'read:order',
  'update:order',
  'delete:order',
  'approve:order',
  'finish:order',
  'cancel:order',

  /* IMAGES */
  'upload:image',
  'read:image',
  'update:image',
  'delete:image',
];
