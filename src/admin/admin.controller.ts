import { Controller, Get } from '@nestjs/common';
import { Roles } from 'src/auth/constants';
import { RolesDecorator } from 'src/roles/roles.decorator';
// import { RolesGuard } from 'src/roles/roles.guard';

@Controller('admin')
// @UseGuards(RolesGuard)
export class AdminController {
  @Get()
  @RolesDecorator(Roles.ADMIN) // Only admins can access this route
  getAdminDashboard() {
    return { message: 'Welcome to the admin dashboard!' };
  }

  @Get('editors')
  // @RolesDecorator(Roles.ADMIN, Roles.EDITOR) // Admins and editors can access this route
  getEditorDashboard() {
    return { message: 'Welcome to the editor dashboard!' };
  }
}
